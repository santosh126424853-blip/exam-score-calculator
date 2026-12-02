import { getAuthUser, json, requireDatabase } from '../_lib/auth.js'

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Feedback API is not configured.' }, 503)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request.' }, 400) }
  const message = String(body?.message || '').trim()
  const category = String(body?.category || 'general').slice(0, 40)
  if (message.length < 5 || message.length > 3000) return json({ error: 'Feedback must be between 5 and 3,000 characters.' }, 400)
  const user = await getAuthUser(request, env)
  await env.DB.prepare('INSERT INTO feedback (id, user_id, category, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), user?.id || null, category, message, 'open', new Date().toISOString()).run()
  return json({ ok: true })
}
