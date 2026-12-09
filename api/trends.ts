const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
  'X-Content-Type-Options': 'nosniff',
}

type Story = { id?: number; type?: string; title?: string; url?: string; by?: string; time?: number; score?: number; descendants?: number; dead?: boolean; deleted?: boolean }

async function fetchLiveTrends() {
  const list = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', { signal: AbortSignal.timeout(8000) })
  if (!list.ok) throw new Error('Could not fetch top stories.')
  const ids = await list.json() as number[]
  const rows = await Promise.all(ids.slice(0, 32).map(async (id, index) => {
    try {
      const response = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) return null
      const story = await response.json() as Story
      if (!story.id || story.type !== 'story' || !story.title || !story.time || story.dead || story.deleted) return null
      const value = story.title.toLowerCase()
      const category = /\b(ai|llm|gpt|model|agent|neural|inference|openai|gemini|anthropic)\b/.test(value) ? 'Artificial intelligence'
        : /\b(open source|github|linux|database|programming language|developer|compiler|framework)\b/.test(value) ? 'Developer tools'
          : /\b(startup|yc|launch|funding|founder|company)\b/.test(value) ? 'Startups'
            : /\b(security|privacy|vulnerability|hacked|breach|malware)\b/.test(value) ? 'Security' : 'Technology'
      const sourceUrl = `https://news.ycombinator.com/item?id=${story.id}`
      return { id: String(story.id), title: story.title, category, source: 'Hacker News', sourceUrl, storyUrl: story.url && /^https?:\/\//i.test(story.url) ? story.url : sourceUrl, author: story.by || 'unknown', rank: index + 1, points: Math.max(0, story.score || 0), comments: Math.max(0, story.descendants || 0), publishedAt: new Date(story.time * 1000).toISOString() }
    } catch { return null }
  }))
  const items = rows.filter((item): item is NonNullable<typeof item> => item !== null)
  if (!items.length) throw new Error('No live stories were available.')
  return items.slice(0, 16)
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: { ...headers, Allow: 'GET' } })
    }

    try {
      const items = await fetchLiveTrends()
      return Response.json({ source: 'Hacker News', fetchedAt: new Date().toISOString(), items }, { headers })
    } catch {
      return Response.json({ error: 'Live trend signals are temporarily unavailable.' }, { status: 502, headers })
    }
  },
}

