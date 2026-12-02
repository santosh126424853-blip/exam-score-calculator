import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  const result = await env.DB.prepare(`SELECT id, title, summary, url, source, published_at AS publishedAt,
    category, relevance_score AS importanceScore FROM current_affairs WHERE status = 'review' ORDER BY created_at DESC LIMIT 100`).all()
  return json({ items: result.results || [] })
}

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user?.isAdmin) return json({ error: 'Admin access required.' }, 403)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request.' }, 400) }
  const id = String(body?.id || '')
  const status = String(body?.status || '')
  if (!id || !['published', 'rejected'].includes(status)) return json({ error: 'Invalid moderation request.' }, 400)
  await env.DB.prepare('UPDATE current_affairs SET status = ?, updated_at = ? WHERE id = ?')
    .bind(status, new Date().toISOString(), id).run()
  return json({ ok: true })
}
