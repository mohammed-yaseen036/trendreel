import { describe, expect, it } from 'vitest'
import { toTrendSignal } from './trends'

describe('toTrendSignal', () => {
  it('maps a live story to a source-linked trend signal', () => {
    const signal = toTrendSignal({ id: 42, type: 'story', title: 'New AI agent tools open sourced', url: 'https://example.com/story', by: 'reader', time: 1_700_000_000, score: 84, descendants: 19 }, 3)
    expect(signal).toMatchObject({ id: '42', category: 'Artificial intelligence', rank: 3, points: 84, comments: 19, author: 'reader', storyUrl: 'https://example.com/story' })
    expect(signal?.sourceUrl).toBe('https://news.ycombinator.com/item?id=42')
  })

  it('rejects deleted, non-story, and unsafe link records', () => {
    expect(toTrendSignal({ id: 1, type: 'comment', title: 'A story', time: 1 }, 1)).toBeNull()
    expect(toTrendSignal({ id: 2, type: 'story', title: 'Deleted', time: 1, deleted: true }, 1)).toBeNull()
    expect(toTrendSignal({ id: 3, type: 'story', title: 'Safe fallback', url: 'javascript:alert(1)', time: 1 }, 1)?.storyUrl).toContain('news.ycombinator.com')
  })
})

