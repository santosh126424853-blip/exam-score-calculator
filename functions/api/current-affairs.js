import { json, requireDatabase } from '../_lib/auth.js'

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) {
    return json({ items: [], months: [], updatedAt: null })
  }
  const url = new URL(request.url)
  const month = (url.searchParams.get('month') || '').trim()

  let query = `
    SELECT id, title, summary, url, source, published_at AS publishedAt,
           category, relevance_score AS importanceScore,
           one_liner_hi AS oneLinerHi, one_liner_en AS oneLinerEn,
           COALESCE(month_key, substr(COALESCE(published_at, created_at), 1, 7)) AS monthKey
    FROM current_affairs
    WHERE status = 'published'
  `
  const params = []
  if (/^\d{4}-\d{2}$/.test(month)) {
    query += ` AND COALESCE(month_key, substr(COALESCE(published_at, created_at), 1, 7)) = ?`
    params.push(month)
  }
  query += ` ORDER BY COALESCE(published_at, created_at) DESC LIMIT 120`

  const stmt = params.length ? env.DB.prepare(query).bind(...params) : env.DB.prepare(query)
  const result = await stmt.all().catch(() => ({ results: [] }))

  const monthsRes = await env.DB.prepare(`
    SELECT DISTINCT COALESCE(month_key, substr(COALESCE(published_at, created_at), 1, 7)) AS monthKey
    FROM current_affairs
    WHERE status = 'published'
    ORDER BY monthKey DESC
    LIMIT 12
  `).all().catch(() => ({ results: [] }))

  const updated = await env.DB.prepare('SELECT MAX(updated_at) AS updatedAt FROM feed_sync_log').first().catch(() => null)
  const months = (monthsRes.results || []).map(r => r.monthKey).filter(Boolean)

  return json({
    items: result.results || [],
    months,
    updatedAt: updated?.updatedAt || null
  })
}
