import { clearSessionCookie, json, requireDatabase, revokeSession } from '../../_lib/auth.js'

export async function onRequestPost({ request, env }) {
  if (requireDatabase(env)) await revokeSession(request, env)
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() })
}
