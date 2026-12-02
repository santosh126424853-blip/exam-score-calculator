import { getAuthUser, json, requireDatabase } from '../_lib/auth.js'
export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Question Bank database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to access full practice question sets.' }, 401)
  const url = new URL(request.url); const exam = (url.searchParams.get('exam') || '').trim().slice(0,180); const section = (url.searchParams.get('section') || '').trim().slice(0,120)
  const rows = await env.DB.prepare(`SELECT id,exam_name AS examName,exam_year AS examYear,shift,question_no AS questionNo,question_id AS questionId,question_text AS questionText,options_json AS optionsJson,correct_answer AS correctAnswer,section,question_hi AS questionHi,question_en AS questionEn,options_hi_json AS optionsHiJson,options_en_json AS optionsEnJson,explanation_hi AS explanationHi,explanation_en AS explanationEn,subject,topic,difficulty,translation_status AS translationStatus FROM question_bank WHERE status='approved' AND rights_status='verified' AND translation_status='verified' AND (?='' OR exam_name=?) AND (?='' OR section=?) ORDER BY exam_year DESC,question_no LIMIT 300`).bind(exam,exam,section,section).all()
  return json({ questions: (rows.results || []).map(row => ({ ...row, correctAnswer: ({'1':'A','2':'B','3':'C','4':'D'}[String(row.correctAnswer)] || row.correctAnswer), optionsHi: safeJson(row.optionsHiJson), optionsEn: safeJson(row.optionsEnJson) })).filter(row => row.questionHi && row.questionEn && ['A','B','C','D'].every(key => row.optionsHi[key] && row.optionsEn[key]) && /^[A-D]$/.test(row.correctAnswer)) })
}
function safeJson(value) { try { return JSON.parse(value || '{}') } catch { return {} } }
