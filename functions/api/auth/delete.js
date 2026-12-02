import { clearSessionCookie, getAuthUser, json, requireDatabase, verifyPassword } from '../../_lib/auth.js'

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Account database is not configured.' }, 503)
  const user = await getAuthUser(request, env)
  if (!user) return json({ error: 'Please sign in first.' }, 401)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request.' }, 400) }
  if (body?.confirmDelete !== true) return json({ error: 'Confirm permanent account deletion.' }, 400)
  const row = await env.DB.prepare('SELECT password_hash,password_salt,auth_provider FROM users WHERE id=? LIMIT 1').bind(user.id).first()
  if (!row) return json({ error: 'Account not found.' }, 404)
  const provider = String(row.auth_provider || 'email')
  if (provider.includes('email')) {
    const password = String(body?.password || '')
    if (!password || !(await verifyPassword(password, row.password_salt, row.password_hash))) return json({ error: 'Your current account password is incorrect.' }, 403)
  } else if (body?.typedConfirmation !== 'DELETE') {
    return json({ error: 'Type DELETE to confirm permanent removal of this account.' }, 400)
  }

  // Remove user-owned private R2 submissions before D1 cascades their metadata.
  if (env.PAPERS && typeof env.PAPERS.delete === 'function') {
    const owned = await env.DB.prepare('SELECT object_key FROM paper_submissions WHERE user_id=?').bind(user.id).all()
    for (const item of owned.results || []) {
      try { await env.PAPERS.delete(item.object_key) } catch { /* D1 deletion proceeds; orphaned objects can be cleaned by an admin. */ }
    }
  }
  await env.DB.prepare('DELETE FROM users WHERE id=?').bind(user.id).run()
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() })
}
