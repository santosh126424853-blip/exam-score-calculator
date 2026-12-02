import { json, requireDatabase } from '../../../_lib/auth.js'

function normalizePhone(value) {
  const digits = String(value || '').replace(/[\s()-]/g, '')
  if (/^\+91[6-9]\d{9}$/.test(digits)) return digits
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`
  return null
}

export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'Account database is not configured.' }, 503)
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_VERIFY_SERVICE_SID) return json({ error: 'Mobile OTP is not configured. Add Twilio Verify secrets in Cloudflare Pages settings.' }, 503)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  if (body?.termsAccepted !== true) return json({ error: 'Accept Terms & Conditions and Privacy Policy before creating/signing into an account.' }, 400)
  const phone = normalizePhone(body?.phone)
  if (!phone) return json({ error: 'Enter a valid Indian 10-digit mobile number.' }, 400)
  const now = new Date()
  const nowIso = now.toISOString()
  const rateKey = `sms:${phone}`
  const previous = await env.DB.prepare('SELECT attempts, window_started_at FROM auth_login_attempts WHERE email=? LIMIT 1').bind(rateKey).first()
  const inWindow = previous && now.getTime() - new Date(previous.window_started_at).getTime() >= 0 && now.getTime() - new Date(previous.window_started_at).getTime() < 15 * 60 * 1000
  if (inWindow && Number(previous.attempts) >= 3) return json({ error: 'Too many OTP requests for this number. Try again in 15 minutes.' }, 429)
  await env.DB.prepare(`INSERT INTO auth_login_attempts (email,attempts,window_started_at,updated_at) VALUES (?,1,?,?)
    ON CONFLICT(email) DO UPDATE SET attempts=CASE WHEN ? THEN auth_login_attempts.attempts+1 ELSE 1 END,
    window_started_at=CASE WHEN ? THEN auth_login_attempts.window_started_at ELSE excluded.window_started_at END,
    updated_at=excluded.updated_at`).bind(rateKey, nowIso, nowIso, inWindow ? 1 : 0, inWindow ? 1 : 0).run()
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`)
  const form = new URLSearchParams({ To: phone, Channel: 'sms' })
  const upstream = await fetch(`https://verify.twilio.com/v2/Services/${env.TWILIO_VERIFY_SERVICE_SID}/Verifications`, {
    method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form
  })
  const payload = await upstream.json().catch(() => ({}))
  if (!upstream.ok) return json({ error: payload.message || 'SMS provider could not send an OTP.' }, 502)
  return json({ ok: true, message: 'OTP request sent. Check your SMS.' })
}
