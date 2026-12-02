import { getAuthUser, json, requireDatabase } from '../_lib/auth.js'

const now = () => new Date().toISOString()
const validKind = new Set(['mock-test', 'manual-score', 'imported-score'])

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Progress database is not configured. Create D1 and bind it as DB.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to view saved progress.' }, 401)
  const result = await env.DB.prepare(`SELECT id, kind, title, score, max_score AS maxScore, correct, wrong, skipped, accuracy, created_at AS createdAt FROM attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`).bind(user.id).all()
  return json({ attempts: result.results || [] })
}

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Progress database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to save progress.' }, 401)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  const { id, kind, title, score, maxScore, correct, wrong, skipped, accuracy } = body || {}
  if (typeof id !== 'string' || id.length > 100 || !validKind.has(kind) || typeof title !== 'string' || !title.trim() || title.length > 180) return json({ error: 'Invalid attempt details.' }, 400)
  const numbers = [score, maxScore, correct, wrong, skipped, accuracy]
  if (!numbers.every(Number.isFinite) || maxScore <= 0 || correct < 0 || wrong < 0 || skipped < 0 || correct + wrong + skipped > 1000 || accuracy < 0 || accuracy > 100) return json({ error: 'Invalid score values.' }, 400)
  await env.DB.prepare(`INSERT OR REPLACE INTO attempts (id,user_id,kind,title,score,max_score,correct,wrong,skipped,accuracy,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(id, user.id, kind, title.trim(), score, maxScore, correct, wrong, skipped, accuracy, now()).run()
  return json({ ok: true }, 201)
}

export async function onRequestDelete({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Progress database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Sign in to manage saved progress.' }, 401)
  await env.DB.prepare('DELETE FROM attempts WHERE user_id = ?').bind(user.id).run()
  return json({ ok: true })
}
