import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'

const clean = (value, max = 5000) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const MAX_QUESTIONS = 300
const MAX_SUBMISSION_BYTES = 2_500_000
const RATE_LIMIT_COUNT = 5
const RATE_WINDOW_MS = 24 * 60 * 60 * 1000

function normalizeCorrect(value) {
  const answer = String(value ?? '').trim().toUpperCase()
  const numeric = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }
  return numeric[answer] || (['A', 'B', 'C', 'D'].includes(answer) ? answer : '')
}

async function hashIp(request) {
  // Store only a one-way digest; never persist the visitor's raw IP address.
  const rawIp = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unavailable'
  const data = new TextEncoder().encode(`examgati-question-submission-v1:${rawIp}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

async function reserveAnonymousSubmission(env, request) {
  const ipHash = await hashIp(request)
  const now = new Date()
  const nowIso = now.toISOString()
  const previous = await env.DB.prepare('SELECT attempts, window_started_at FROM paper_submission_rate_limits WHERE ip_hash=? LIMIT 1').bind(ipHash).first()
  const started = previous?.window_started_at ? Date.parse(previous.window_started_at) : 0
  const inWindow = Number.isFinite(started) && started > 0 && now.getTime() - started >= 0 && now.getTime() - started < RATE_WINDOW_MS
  if (inWindow && Number(previous?.attempts || 0) >= RATE_LIMIT_COUNT) return false
  await env.DB.prepare(`INSERT INTO paper_submission_rate_limits (ip_hash,attempts,window_started_at,updated_at)
    VALUES (?,1,?,?)
    ON CONFLICT(ip_hash) DO UPDATE SET
      attempts=CASE WHEN julianday(?) - julianday(paper_submission_rate_limits.window_started_at) >= 1 THEN 1 ELSE paper_submission_rate_limits.attempts+1 END,
      window_started_at=CASE WHEN julianday(?) - julianday(paper_submission_rate_limits.window_started_at) >= 1 THEN excluded.window_started_at ELSE paper_submission_rate_limits.window_started_at END,
      updated_at=excluded.updated_at`)
    .bind(ipHash, nowIso, nowIso, nowIso, nowIso).run()
  return true
}

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Question Bank database is not configured. Your score calculation can still work.' }, 503)
  if (!env.PAPERS || typeof env.PAPERS.put !== 'function') return json({ error: 'Private paper storage is not configured. Your score calculation can still work.' }, 503)

  const origin = request.headers.get('Origin')
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return json({ error: 'Cross-site question submissions are not accepted.' }, 403)
    } catch { return json({ error: 'Invalid request origin.' }, 403) }
  }
  if (Number(request.headers.get('content-length') || 0) > MAX_SUBMISSION_BYTES) return json({ error: 'Question submission is larger than the allowed limit.' }, 413)

  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  if (body?.consent !== true || body?.rightsAttested !== true) {
    return json({ error: 'The required processing and question-sharing permission was not recorded.' }, 400)
  }
  const consentVersion = clean(body.consentVersion, 80)
  if (!consentVersion) return json({ error: 'Consent version is required.' }, 400)

  const examName = clean(body.examName, 180)
  if (!examName) return json({ error: 'Exam name is required.' }, 400)
  const questions = Array.isArray(body.questions) ? body.questions.slice(0, MAX_QUESTIONS) : []
  if (!questions.length) return json({ error: 'No extractable question text was supplied.' }, 400)

  const sanitized = []
  for (const item of questions) {
    const stem = clean(item?.stem, 5000)
    const sourceOptions = item?.options && typeof item.options === 'object' ? item.options : {}
    const safeOptions = {}
    for (const [key, value] of Object.entries(sourceOptions)) {
      const optionKey = String(key).toUpperCase()
      if (!/^[1-4ABCD]$/.test(optionKey)) continue
      const optionText = clean(value, 1000)
      if (optionText) safeOptions[optionKey] = optionText
    }
    const correctAnswer = normalizeCorrect(item?.correctAnswer)
    // A Question Bank record must contain the actual question, all four options and an answer.
    if (!stem || !['A', 'B', 'C', 'D'].every(letter => safeOptions[letter] || safeOptions[String('ABCD'.indexOf(letter) + 1)]) || !correctAnswer) continue
    sanitized.push({
      questionNo: clean(item.questionNo, 12),
      questionId: clean(item.questionId, 80),
      stem,
      options: {
        A: safeOptions.A || safeOptions['1'],
        B: safeOptions.B || safeOptions['2'],
        C: safeOptions.C || safeOptions['3'],
        D: safeOptions.D || safeOptions['4']
      },
      correctAnswer,
      section: clean(item.section, 120)
    })
  }
  if (!sanitized.length) return json({ error: 'No complete question with four options and a recognized correct answer was available.' }, 422)

  const allowed = await reserveAnonymousSubmission(env, request)
  if (!allowed) return json({ error: 'Daily question-sharing limit reached for this network. Your score is still available; try sharing again later.' }, 429)

  const id = crypto.randomUUID()
  const objectKey = `pending/${id}.json`
  const now = new Date().toISOString()
  const rawDate = clean(body.examDate, 40)
  const parsedYear = Number(body.examYear) || (rawDate ? new Date(rawDate).getFullYear() : NaN)
  const examYear = Number.isInteger(parsedYear) && parsedYear >= 1950 && parsedYear <= 2100 ? parsedYear : null
  const safePayload = {
    schema: 2,
    submissionId: id,
    submittedAt: now,
    consentVersion,
    examName,
    examDate: rawDate,
    examYear,
    shift: clean(body.shift, 120),
    questions: sanitized
  }

  try {
    await env.PAPERS.put(objectKey, JSON.stringify(safePayload), {
      httpMetadata: { contentType: 'application/json', cacheControl: 'private, no-store' },
      customMetadata: { submissionId: id, reviewStatus: 'pending', privacy: 'anonymized-question-content-only' }
    })
    await env.DB.prepare(`INSERT INTO paper_submissions
      (id,user_id,exam_name,exam_date,exam_year,shift,question_count,object_key,consent_recorded,rights_attested,consent_version,rights_status,status,created_at,updated_at)
      VALUES (?,NULL,?,?,?,?,?,?,1,1,?,'pending_review','review',?,?)`)
      .bind(id, examName, rawDate, examYear, safePayload.shift, sanitized.length, objectKey, consentVersion, now, now).run()

    const statements = sanitized.map(question => env.DB.prepare(`INSERT INTO question_bank
      (id,submission_id,exam_name,exam_year,shift,question_no,question_id,question_text,options_json,correct_answer,section,source_language,translation_status,rights_status,status,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(crypto.randomUUID(), id, examName, examYear, safePayload.shift, question.questionNo || '', question.questionId || null,
        question.stem, JSON.stringify(question.options), question.correctAnswer, question.section || null,
        'unknown', 'unverified', 'pending_review', 'review', now))
    if (statements.length) await env.DB.batch(statements)
  } catch (error) {
    await env.DB.prepare('DELETE FROM paper_submissions WHERE id=?').bind(id).run().catch(() => undefined)
    await env.PAPERS.delete(objectKey).catch(() => undefined)
    return json({ error: `Question data could not be saved: ${error instanceof Error ? error.message : 'storage error'}` }, 500)
  }

  return json({
    ok: true,
    submissionId: id,
    questionCount: sanitized.length,
    status: 'review',
    message: 'Anonymized questions were received for private admin and rights review. They are not public and cannot be used in books until rights are verified.'
  }, 201)
}
