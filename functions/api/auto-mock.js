import { json, requireDatabase } from '../_lib/auth.js'

export async function onRequestGet({ request, env }) {
  if (!requireDatabase(env)) {
    return json({ papers: [], notices: [], latestSets: [], freshCaPool: [] })
  }
  const url = new URL(request.url)
  const exam = (url.searchParams.get('exam') || '').trim().slice(0, 120)

  const papersRes = await env.DB.prepare(`
    SELECT id, exam_name AS examName, exam_year AS examYear, shift, question_count AS questionCount, created_at AS publishedAt
    FROM paper_submissions
    WHERE status IN ('approved', 'review')
      AND (? = '' OR exam_name LIKE ?)
    ORDER BY exam_year DESC, created_at DESC
    LIMIT 50
  `).bind(exam, `%${exam}%`).all().catch(() => ({ results: [] }))

  const noticesRes = await env.DB.prepare(`
    SELECT id, exam_name AS examName, portal_url AS portalUrl, headline, published_at AS publishedAt
    FROM official_feed_log
    ORDER BY published_at DESC
    LIMIT 18
  `).all().catch(() => ({ results: [] }))

  const latestSetsRes = await env.DB.prepare(`
    SELECT id, exam_name AS examName, exam_year AS examYear, shift, question_count AS questionCount, created_at AS publishedAt
    FROM paper_submissions
    WHERE status IN ('approved', 'review')
    ORDER BY created_at DESC
    LIMIT 6
  `).all().catch(() => ({ results: [] }))

  const freshCaRes = await env.DB.prepare(`
    SELECT id, title, category, one_liner_hi AS oneLinerHi, one_liner_en AS oneLinerEn, published_at AS publishedAt
    FROM current_affairs
    WHERE status = 'published'
    ORDER BY published_at DESC
    LIMIT 20
  `).all().catch(() => ({ results: [] }))

  return json({
    papers: papersRes.results || [],
    notices: noticesRes.results || [],
    latestSets: latestSetsRes.results || [],
    freshCaPool: freshCaRes.results || []
  })
}
