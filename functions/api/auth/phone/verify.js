import { createSession, getAuthUser, json, makeSalt, hashPassword, requireDatabase } from '../../../_lib/auth.js'

function normalizePhone(value) {
  const digits = String(value || '').replace(/[\s()-]/g, '')
  if (/^\+91[6-9]\d{9}$/.test(digits)) return digits
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`
  return null
}
function randomText(size = 32) {
  const bytes = new Uint8Array(size); crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}
export async function onRequestPost({ request, env }) {
  if (!requireDatabase(env)) return json({ error: 'D1 database is not configured.' }, 503)
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_VERIFY_SERVICE_SID) return json({ error: 'Mobile OTP provider is not configured.' }, 503)
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON.' }, 400) }
  if (body?.termsAccepted !== true) return json({ error: 'Accept Terms & Conditions and Privacy Policy.' }, 400)
  const phone = normalizePhone(body?.phone)
  const code = String(body?.code || '').trim()
  if (!phone || !/^\d{4,10}$/.test(code)) return json({ error: 'Enter a valid mobile number and OTP.' }, 400)
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`)
  const form = new URLSearchParams({ To: phone, Code: code })
  const upstream = await fetch(`https://verify.twilio.com/v2/Services/${env.TWILIO_VERIFY_SERVICE_SID}/VerificationCheck`, {
    method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form
  })
  const verification = await upstream.json().catch(() => ({}))
  if (!upstream.ok || verification.status !== 'approved') return json({ error: verification.message || 'OTP is invalid or expired.' }, 401)

  const signedInUser = await getAuthUser(request, env)
  const rateKey = `sms:${phone}`
  let user = await env.DB.prepare('SELECT id, email, phone, is_admin AS isAdmin, auth_provider AS authProvider FROM users WHERE phone = ? LIMIT 1').bind(phone).first()

  if (signedInUser) {
    if (user && user.id !== signedInUser.id) return json({ error: 'This mobile number is already linked to a different ExamGati account. Sign in to that account or contact support.' }, 409)
    if (!user) {
      const providerRow = await env.DB.prepare('SELECT auth_provider FROM users WHERE id=? LIMIT 1').bind(signedInUser.id).first()
      const currentProvider = String(providerRow?.auth_provider || 'email')
      const nextProvider = currentProvider.includes('phone') ? currentProvider : `${currentProvider}+phone`
      try {
        await env.DB.prepare('UPDATE users SET phone=?, auth_provider=? WHERE id=?').bind(phone, nextProvider, signedInUser.id).run()
      } catch {
        return json({ error: 'This mobile number could not be linked because it is already associated with another account.' }, 409)
      }
    }
    const linked = await env.DB.prepare('SELECT id, email, phone, is_admin AS isAdmin, auth_provider AS authProvider FROM users WHERE id=? LIMIT 1').bind(signedInUser.id).first()
    return json({ user: { id: linked.id, email: linked.email?.endsWith('@phone.examgati.invalid') ? null : linked.email, phone: linked.phone || phone, authProvider: linked.authProvider || 'email+phone', isAdmin: Number(linked.isAdmin) === 1 }, linked: true })
  }

  if (!user) {
    const id = crypto.randomUUID(); const salt = makeSalt(); const passwordHash = await hashPassword(randomText(32), salt)
    // D1's existing users table requires email; this reserved internal address is never shown to the student.
    const internalEmail = `${phone.replace(/\D/g, '')}@phone.examgati.invalid`
    try {
      await env.DB.prepare('INSERT INTO users (id,email,password_hash,password_salt,is_admin,terms_version,created_at,phone,auth_provider) VALUES (?,?,?,?,0,?,?,?,?)')
        .bind(id, internalEmail, passwordHash, salt, '2026-11-30', new Date().toISOString(), phone, 'phone').run()
    } catch (error) { return json({ error: 'Could not create this mobile account. If this number is already linked, sign in using its existing method.' }, 409) }
    user = { id, email: null, phone, authProvider: 'phone', isAdmin: 0 }
  }
  await env.DB.prepare('DELETE FROM auth_login_attempts WHERE email=?').bind(rateKey).run()
  const cookie = await createSession(request, env, user.id)
  return json({ user: { id: user.id, email: user.email?.endsWith('@phone.examgati.invalid') ? null : user.email, phone: user.phone || phone, authProvider: user.authProvider || 'phone', isAdmin: Number(user.isAdmin) === 1 } }, 200, { 'Set-Cookie': cookie })
}
