export type TrendSignal = {
  id: string
  title: string
  category: string
  source: 'Hacker News'
  sourceUrl: string
  storyUrl: string
  author: string
  rank: number
  points: number
  comments: number
  publishedAt: string
}

type HackerNewsItem = {
  id?: number
  type?: string
  title?: string
  url?: string
  by?: string
  time?: number
  score?: number
  descendants?: number
  dead?: boolean
  deleted?: boolean
}

function categoryFor(title: string): string {
  const value = title.toLowerCase()
  if (/\b(ai|llm|gpt|model|agent|neural|inference|openai|gemini|anthropic)\b/.test(value)) return 'Artificial intelligence'
  if (/\b(open source|github|linux|database|programming language|developer|compiler|framework)\b/.test(value)) return 'Developer tools'
  if (/\b(startup|yc|launch|funding|founder|company)\b/.test(value)) return 'Startups'
  if (/\b(security|privacy|vulnerability|hacked|breach|malware)\b/.test(value)) return 'Security'
  return 'Technology'
}

export function toTrendSignal(item: HackerNewsItem, rank: number): TrendSignal | null {
  if (!item.id || item.type !== 'story' || !item.title || item.dead || item.deleted || !item.time) return null
  const sourceUrl = `https://news.ycombinator.com/item?id=${item.id}`
  const storyUrl = item.url && /^https?:\/\//i.test(item.url) ? item.url : sourceUrl
  return {
    id: String(item.id),
    title: item.title,
    category: categoryFor(item.title),
    source: 'Hacker News',
    sourceUrl,
    storyUrl,
    author: item.by || 'unknown',
    rank,
    points: Math.max(0, item.score || 0),
    comments: Math.max(0, item.descendants || 0),
    publishedAt: new Date(item.time * 1000).toISOString(),
  }
}

export async function fetchHackerNewsTrends(fetcher: typeof fetch = fetch): Promise<TrendSignal[]> {
  const listResponse = await fetcher('https://hacker-news.firebaseio.com/v0/topstories.json', { signal: AbortSignal.timeout(8000) })
  if (!listResponse.ok) throw new Error('Hacker News could not return its top stories.')
  const ids = await listResponse.json() as number[]
  const entries = await Promise.all(ids.slice(0, 32).map(async (id, index) => {
    try {
      const response = await fetcher(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) return null
      return toTrendSignal(await response.json() as HackerNewsItem, index + 1)
    } catch {
      return null
    }
  }))
  const stories = entries.filter((item): item is TrendSignal => item !== null)
  if (!stories.length) throw new Error('No live Hacker News stories were available.')
  return stories.slice(0, 16)
}

export async function loadTrendSignals(fetcher: typeof fetch = fetch): Promise<TrendSignal[]> {
  try {
    const response = await fetcher('/api/trends', { signal: AbortSignal.timeout(10000) })
    if (response.ok) {
      const body = await response.json() as { items?: TrendSignal[] }
      if (Array.isArray(body.items) && body.items.length) return body.items
    }
  } catch {
    // Local Vite development has no Vercel function; use the same public source directly.
  }
  return fetchHackerNewsTrends(fetcher)
}

