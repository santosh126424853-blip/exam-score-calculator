import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'

const SUBJECTS = new Set(['Mathematics', 'Reasoning', 'General Knowledge', 'General Science', 'English', 'Computer'])
const DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard'])
const clean = (value, max = 5000) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

function optionLetters(value) {
  const parsed = typeof value === 'string' ? safeJson(value) : (value || {})
  const map = { A: parsed.A ?? parsed['1'], B: parsed.B ?? parsed['2'], C: parsed.C ?? parsed['3'], D: parsed.D ?? parsed['4'] }
  return Object.fromEntries(Object.entries(map).map(([key, text]) => [key, clean(text, 1000)]))
}
function safeJson(value) {
  try { return JSON.parse(value || '{}') } catch { return {} }
}

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  const url = new URL(request.url)
  const submissionId = String(url.searchParams.get('submissionId') || '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) return json({ error: 'Provide a valid paper submission ID.' }, 400)
  const submission = await env.DB.prepare("SELECT id FROM paper_submissions WHERE id=? AND status='approved' AND rights_status='verified' LIMIT 1").bind(submissionId).first()
  if (!submission) return json({ error: 'Approve the paper and verify reuse rights before preparing practice questions.' }, 409)
  const result = await env.DB.prepare(`SELECT id, submission_id AS submissionId, question_no AS questionNo, question_id AS questionId,
    question_text AS questionText, options_json AS optionsJson, correct_answer AS correctAnswer, section,
    question_hi AS questionHi, question_en AS questionEn, options_hi_json AS optionsHiJson,
    options_en_json AS optionsEnJson, explanation_hi AS explanationHi, explanation_en AS explanationEn,
    subject, topic, difficulty, translation_status AS translationStatus
    FROM question_bank WHERE submission_id=? AND rights_status='verified' AND status='approved'
    ORDER BY CAST(question_no AS INTEGER) LIMIT 300`).bind(submissionId).all()
  return json({ questions: (result.results || []).map(row => ({
    id: row.id, submissionId: row.submissionId, questionNo: row.questionNo, questionId: row.questionId,
    questionText: row.questionText, options: optionLetters(row.optionsJson), correctAnswer: ({ '1':'A','2':'B','3':'C','4':'D' })[String(row.correctAnswer)] || row.correctAnswer,
    section: row.section, questionHi: row.questionHi || '', questionEn: row.questionEn || '',
    optionsHi: optionLetters(row.optionsHiJson), optionsEn: optionLetters(row.optionsEnJson),
    explanationHi: row.explanationHi || '', explanationEn: row.explanationEn || '', subject: row.subject || 'General Knowledge',
    topic: row.topic || row.section || 'Previous Paper', difficulty: DIFFICULTIES.has(row.difficulty) ? row.difficulty : 'Medium',
    translationStatus: row.translationStatus
  })) })
}

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  const id = String(body?.id || '').trim()
  const questionHi = clean(body?.questionHi)
  const questionEn = clean(body?.questionEn)
  const optionsHi = optionLetters(body?.optionsHi)
  const optionsEn = optionLetters(body?.optionsEn)
  const subject = clean(body?.subject, 80)
  const topic = clean(body?.topic, 120)
  const difficulty = clean(body?.difficulty, 20)
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Invalid question ID.' }, 400)
  if (body?.translationVerified !== true) return json({ error: 'Confirm that the Hindi and English questions/options were checked by a human reviewer.' }, 400)
  if (!questionHi || !questionEn || !['A','B','C','D'].every(key => optionsHi[key] && optionsEn[key])) return json({ error: 'Both languages must contain the full question and all four options.' }, 422)
  if (!SUBJECTS.has(subject) || !topic || !DIFFICULTIES.has(difficulty)) return json({ error: 'Choose a valid subject, topic and difficulty.' }, 400)
  const row = await env.DB.prepare(`SELECT q.id FROM question_bank q JOIN paper_submissions p ON p.id=q.submission_id
    WHERE q.id=? AND q.status='approved' AND q.rights_status='verified' AND p.status='approved' AND p.rights_status='verified' LIMIT 1`).bind(id).first()
  if (!row) return json({ error: 'Question is not from an approved, rights-verified paper.' }, 404)
  await env.DB.prepare(`UPDATE question_bank SET question_hi=?, question_en=?, options_hi_json=?, options_en_json=?,
    explanation_hi=?, explanation_en=?, subject=?, topic=?, difficulty=?, translation_status='verified'
    WHERE id=?`).bind(questionHi, questionEn, JSON.stringify(optionsHi), JSON.stringify(optionsEn), clean(body?.explanationHi, 2000), clean(body?.explanationEn, 2000), subject, topic, difficulty, id).run()
  return json({ ok: true, translationStatus: 'verified', message: 'Human-reviewed bilingual question saved for ExamGati practice sets.' })
}
