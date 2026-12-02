import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'
export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  const rows = await env.DB.prepare(`SELECT id,exam_name AS examName,exam_date AS examDate,exam_year AS examYear,shift,question_count AS questionCount,rights_status AS rightsStatus,status,created_at AS createdAt FROM paper_submissions WHERE status='review' OR (status='approved' AND EXISTS (SELECT 1 FROM question_bank q WHERE q.submission_id=paper_submissions.id AND q.translation_status!='verified')) ORDER BY created_at ASC LIMIT 100`).all()
  return json({ submissions: rows.results || [] })
}
export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  const id = String(body?.id || '').trim(); const decision = body?.decision
  if (!id || !['approve','reject'].includes(decision)) return json({ error: 'Provide a submission ID and approve/reject decision.' }, 400)
  const existing = await env.DB.prepare(`SELECT id FROM paper_submissions WHERE id=? AND status='review' LIMIT 1`).bind(id).first()
  if (!existing) return json({ error: 'Submission not found or already reviewed.' }, 404)
  const now = new Date().toISOString()
  if (decision === 'reject') {
    await env.DB.prepare(`UPDATE paper_submissions SET status='rejected',rights_status='rejected',review_note=?,reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=?`).bind(String(body?.reviewNote || 'Rejected during admin review').slice(0,500), user.id, now, now, id).run()
    await env.DB.prepare(`UPDATE question_bank SET status='rejected',rights_status='rejected' WHERE submission_id=?`).bind(id).run()
    return json({ ok: true, status: 'rejected' })
  }
  if (body?.rightsVerified !== true || !String(body?.reviewNote || '').trim()) return json({ error: 'To approve, explicitly confirm that reuse rights/licence were reviewed and add a review note.' }, 400)
  await env.DB.prepare(`UPDATE paper_submissions SET status='approved',rights_status='verified',review_note=?,reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=?`).bind(String(body.reviewNote).slice(0,500), user.id, now, now, id).run()
  await env.DB.prepare(`UPDATE question_bank SET status='approved',rights_status='verified' WHERE submission_id=?`).bind(id).run()
  return json({ ok: true, status: 'approved', note: 'Rights verification recorded by admin. Add bilingual verified translations before questions are returned by the Question Bank API.' })
}
