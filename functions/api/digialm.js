const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff'
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS })
}

function allowedUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'cdn.digialm.com') return null
    if (url.username || url.password || !/\.html?$/i.test(url.pathname)) return null
    return url
  } catch {
    return null
  }
}

export async function onRequestPost({ request }) {
  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request. Send JSON containing the response-sheet URL.' }, 400) }
  if (typeof body?.url !== 'string' || body.url.length > 4096) return json({ error: 'A valid DigiAlm response-sheet URL is required.' }, 400)

  let target = allowedUrl(body.url)
  if (!target) return json({ error: 'Only public HTTPS HTML pages hosted on cdn.digialm.com are supported.' }, 400)

  try {
    let upstream
    // Follow only redirects that remain on cdn.digialm.com. Do not operate as a generic proxy.
    for (let attempt = 0; attempt < 4; attempt++) {
      upstream = await fetch(target.toString(), {
        method: 'GET', redirect: 'manual',
        headers: { 'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8', 'User-Agent': 'Mozilla/5.0 (compatible; ExamGatiResponseReader/1.0)' },
        signal: AbortSignal.timeout(15000)
      })
      if (![301, 302, 303, 307, 308].includes(upstream.status)) break
      const location = upstream.headers.get('Location')
      if (!location) return json({ error: 'DigiAlm returned a redirect without a destination.' }, 502)
      const next = allowedUrl(new URL(location, target).toString())
      if (!next) return json({ error: 'DigiAlm redirected outside its public HTML host. For safety, the redirect was stopped.' }, 403)
      target = next
    }
    if (!upstream) return json({ error: 'DigiAlm did not return a response.' }, 502)
    if ([301, 302, 303, 307, 308].includes(upstream.status)) return json({ error: 'Too many redirects from DigiAlm.' }, 502)
    if (!upstream.ok) return json({ error: `DigiAlm returned HTTP ${upstream.status}. Save the response sheet as an HTML file from Chrome and upload that file instead.` }, 502)

    const contentType = upstream.headers.get('content-type') || ''
    if (contentType && !/html|text\/plain/i.test(contentType)) return json({ error: 'The DigiAlm URL did not return an HTML document.' }, 415)
    const contentLength = Number(upstream.headers.get('content-length') || 0)
    if (contentLength > 6 * 1024 * 1024) return json({ error: 'The HTML response is larger than the 6 MB safety limit.' }, 413)
    const html = await upstream.text()
    if (!html || html.length > 6 * 1024 * 1024) return json({ error: 'The HTML response is empty or larger than the 6 MB safety limit.' }, 413)
    if (!/<html[\s>]/i.test(html) || !/questionRowTbl|Question ID\s*:/i.test(html)) return json({ error: 'The page does not look like a supported DigiAlm response sheet. It may require a browser login or a different format.' }, 422)

    // HTML stays in this response for in-browser parsing; it is not persisted or logged.
    return json({ html })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown fetch error'
    return json({ error: `Could not retrieve the public DigiAlm page: ${message}. Save the HTML from Chrome and upload it if this continues.` }, 502)
  }
}
