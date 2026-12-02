import { getAuthUser, json, requireDatabase } from '../../../_lib/auth.js'

function cookie(name, value) { return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` }
export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: 'Google OAuth is not configured. Add Google Client ID and Client Secret in Cloudflare Pages settings.' }, 503)
  const url = new URL(request.url)
  if (url.searchParams.get('termsAccepted') !== '1') return json({ error: 'Accept the Terms & Conditions and Privacy Policy before continuing with Google.' }, 400)
  const state = crypto.randomUUID() + crypto.randomUUID()
  const redirectUri = env.GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`
  const user = await getAuthUser(request, env)
  const params = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' })
  const headers = new Headers({ Location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, 'Cache-Control': 'no-store' })
  headers.append('Set-Cookie', cookie('eg_oauth_state', state))
  headers.append('Set-Cookie', cookie('eg_oauth_link', user?.id || ''))
  return new Response(null, { status: 302, headers })
}
