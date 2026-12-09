import { fetchHackerNewsTrends } from '../src/trends'

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
  'X-Content-Type-Options': 'nosniff',
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: { ...headers, Allow: 'GET' } })
    }

    try {
      const items = await fetchHackerNewsTrends()
      return Response.json({ source: 'Hacker News', fetchedAt: new Date().toISOString(), items }, { headers })
    } catch {
      return Response.json({ error: 'Live trend signals are temporarily unavailable.' }, { status: 502, headers })
    }
  },
}

