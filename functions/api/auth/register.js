import { json } from '../../_lib/auth.js'

export async function onRequest() {
  return json({ error: 'Email/password registration is not offered. Use Google sign-in or Indian mobile OTP.' }, 410)
}
