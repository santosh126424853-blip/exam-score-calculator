import { createSession, getAuthUser, json, makeSalt, hashPassword, requireDatabase } from '../../../_lib/auth.js'
function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || ''
  const found = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return found ? decodeURIComponent(found[1]) : ''
}
function clearCookie(name) { return `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` }
function randomSecret(size = 40) { const bytes = new Uint8Array(size); crypto.getRandomValues(bytes); return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'') }
function redirect(request, path, error) { const url = new URL(path, request.url); if (error) url.searchParams.set('authError', error); const headers = new Headers({ Location: url.toString(), 'Cache-Control': 'no-store' }); headers.append('Set-Cookie', clearCookie('eg_oauth_state')); headers.append('Set-Cookie', clearCookie('eg_oauth_link')); return new Response(null, { status: 302, headers }) }
export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return redirect(request, '/?authError=database_not_configured')
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return redirect(request, '/?authError=google_oauth_not_configured')
  const url = new URL(request.url); const code = url.searchParams.get('code'); const state = url.searchParams.get('state')
  if (!code || !state || state !== readCookie(request, 'eg_oauth_state')) return redirect(request, '/?authError=invalid_oauth_state')
  const redirectUri = env.GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`
  try {
    const form = new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' })
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form })
    const token = await tokenResponse.json().catch(() => ({}))
    if (!tokenResponse.ok || !token.id_token) return redirect(request, '/?authError=google_token_exchange_failed')
    const infoResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token.id_token)}`)
    const info = await infoResponse.json().catch(() => ({}))
    const expiry = Number(info.exp || 0)
    if (!infoResponse.ok || info.aud !== env.GOOGLE_CLIENT_ID || !['accounts.google.com','https://accounts.google.com'].includes(info.iss) || info.email_verified !== 'true' || !info.sub || !info.email || expiry <= Math.floor(Date.now()/1000)) return redirect(request, '/?authError=google_identity_not_verified')

    const currentUser = await getAuthUser(request, env)
    const requestedLinkId = readCookie(request, 'eg_oauth_link')
    let user = null
    if (currentUser && requestedLinkId && currentUser.id === requestedLinkId) {
      const duplicate = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ? AND id <> ? LIMIT 1').bind(info.sub, currentUser.id).first()
      if (duplicate) return redirect(request, '/?authError=google_account_already_linked')
      await env.DB.prepare(`UPDATE users SET google_sub = ?, auth_provider = CASE WHEN instr(auth_provider, 'google') > 0 THEN auth_provider WHEN auth_provider = 'phone' THEN 'phone+google' WHEN auth_provider = 'email' THEN 'email+google' ELSE auth_provider || '+google' END WHERE id = ?`).bind(info.sub, currentUser.id).run()
      user = { id: currentUser.id }
    } else {
      user = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ? LIMIT 1').bind(info.sub).first()
      if (!user) {
        user = await env.DB.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE LIMIT 1').bind(String(info.email).toLowerCase()).first()
        if (user) {
          await env.DB.prepare(`UPDATE users SET google_sub = ?, auth_provider = CASE WHEN auth_provider = 'email' THEN 'email+google' ELSE auth_provider END WHERE id = ?`).bind(info.sub, user.id).run()
        } else {
          const id = crypto.randomUUID(); const salt = makeSalt(); const passwordHash = await hashPassword(randomSecret(), salt)
          await env.DB.prepare('INSERT INTO users (id,email,password_hash,password_salt,is_admin,terms_version,created_at,google_sub,auth_provider) VALUES (?,?,?,?,0,?,?,?,?)')
            .bind(id, String(info.email).toLowerCase(), passwordHash, salt, '2026-11-30', new Date().toISOString(), info.sub, 'google').run()
          user = { id }
        }
      }
    }
    const cookie = await createSession(request, env, user.id)
    const headers = new Headers({ Location: new URL('/?login=success', request.url).toString(), 'Cache-Control': 'no-store', 'Set-Cookie': cookie })
    headers.append('Set-Cookie', clearCookie('eg_oauth_state')); headers.append('Set-Cookie', clearCookie('eg_oauth_link'))
    return new Response(null, { status: 302, headers })
  } catch (error) {
    return redirect(request, `/?authError=${encodeURIComponent(error instanceof Error ? error.message.slice(0,100) : 'google_callback_failed')}`)
  }
}
