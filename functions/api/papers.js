import { getAuthUser, json, requireDatabase } from '../_lib/auth.js'
export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Paper Library database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to browse the Previous Paper Library.' }, 401)
  const url = new URL(request.url); const exam = (url.searchParams.get('exam') || '').trim().slice(0,180); const year = Number(url.searchParams.get('year')) || null
  const rows = await env.DB.prepare(`SELECT id,exam_name AS examName,exam_year AS examYear,shift,question_count AS questionCount,created_at AS publishedAt FROM paper_submissions WHERE status='approved' AND rights_status='verified' AND (?='' OR exam_name=?) AND (? IS NULL OR exam_year=?) ORDER BY exam_year DESC,exam_name,shift LIMIT 100`).bind(exam,exam,year,year).all()
  return json({ papers: rows.results || [] })
}
