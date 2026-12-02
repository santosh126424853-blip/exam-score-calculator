import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'
export async function onRequestGet({ request, env, params }) {
  if (!requireDatabase(env) || !env.PAPERS || typeof env.PAPERS.get !== 'function') return json({ error: 'Paper storage is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to view the Previous Paper Library.' }, 401)
  const id = String(params?.id || '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Invalid paper ID.' }, 400)
  const row = await env.DB.prepare(`SELECT object_key AS objectKey, exam_name AS examName, exam_year AS examYear, shift FROM paper_submissions WHERE id=? AND status='approved' AND rights_status='verified' LIMIT 1`).bind(id).first()
  if (!row) return json({ error: 'This paper is not published or rights-verified.' }, 404)
  const object = await env.PAPERS.get(row.objectKey)
  if (!object) return json({ error: 'Paper content is not available in storage.' }, 404)
  const data = await object.json()
  return json({ examName: row.examName, examYear: row.examYear, shift: row.shift, questions: Array.isArray(data.questions) ? data.questions : [] })
}
