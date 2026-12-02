const COOKIE_NAME = '__Host-eg_session'
const SESSION_DAYS = 7
const encoder = new TextEncoder()

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  })
}

export function requireDatabase(env) {
  return Boolean(env?.DB && typeof env.DB.prepare === 'function')
}

function base64url(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function randomToken(size = 32) {
  const bytes = new Uint8Array(size)
  crypto.getRandomValues(bytes)
  return base64url(bytes)
}

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return base64url(new Uint8Array(digest))
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 210000, hash: 'SHA-256' }, key, 256)
  return base64url(new Uint8Array(bits))
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let mismatch = 0
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return mismatch === 0
}

function getCookie(request, name) {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}=([^;]+)`))
  return match ? decodeURIComponent(match[1]) : ''
}

function sessionCookie(value, maxAge) {
  const parts = [`${COOKIE_NAME}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`)
  return parts.join('; ')
}

export async function createSession(request, env, userId) {
  const token = randomToken(32)
  const tokenHash = await sha256(token)
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString()
  const id = crypto.randomUUID()
  await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, userId, tokenHash, expiresAt, new Date().toISOString()).run()
  return sessionCookie(token, SESSION_DAYS * 86400)
}

export async function getAuthUser(request, env) {
  if (!requireDatabase(env)) return null
  const token = getCookie(request, COOKIE_NAME)
  if (!token) return null
  const tokenHash = await sha256(token)
  const now = new Date().toISOString()
  const row = await env.DB.prepare(`
    SELECT u.id, u.email, u.phone, u.is_admin AS isAdmin, u.auth_provider AS authProvider
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1
  `).bind(tokenHash, now).first()
  if (!row) return null
  return { id: row.id, email: row.email && !String(row.email).endsWith('@phone.examgati.invalid') ? row.email : null, phone: row.phone || null, authProvider: row.authProvider || 'email', isAdmin: Number(row.isAdmin) === 1 }
}

export function clearSessionCookie() {
  return sessionCookie('', 0)
}

export async function revokeSession(request, env) {
  if (!requireDatabase(env)) return
  const token = getCookie(request, COOKIE_NAME)
  if (token) {
    const tokenHash = await sha256(token)
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
  }
}

export async function verifyPassword(password, salt, expectedHash) {
  const actual = await passwordHash(password, salt)
  return constantTimeEqual(actual, expectedHash)
}

export async function hashPassword(password, salt) {
  return passwordHash(password, salt)
}

export function makeSalt() {
  return randomToken(18)
}

export function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
