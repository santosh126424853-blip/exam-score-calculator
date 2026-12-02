import { getAuthUser, json, requireDatabase } from '../../_lib/auth.js'

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) return json({ user: null, configured: false }, 200)
  const user = await getAuthUser(request, env)
  return json({ user, configured: true })
}
