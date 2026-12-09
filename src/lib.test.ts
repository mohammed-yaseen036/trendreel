import { describe, expect, it } from 'vitest'
import { generateScript, scoreScript } from './lib'

describe('generateScript', () => {
  it('returns a complete Hinglish script for the selected topic', () => {
    const result = generateScript('AI study buddy', 'Curious', 'Hinglish')
    expect(result.hook).toContain('AI study buddy')
    expect(result.beats).toHaveLength(3)
    expect(result.cta.length).toBeGreaterThan(0)
    expect(result.hashtags).toContain('#Shorts')
  })

  it('supports English output and an empty topic safely', () => {
    const result = generateScript('', 'Confident', 'English')
    expect(result.hook).toContain('AI tools')
    expect(result.hook).not.toContain('Kya')
  })

  it('changes the hook framing for the selected tone', () => {
    expect(generateScript('AI agents', 'Playful', 'English').hook).not.toBe(generateScript('AI agents', 'Friendly', 'English').hook)
  })

  it('uses the selected topic in the story beats and avoids generic filler', () => {
    const result = generateScript('Local-first note taking', 'Curious', 'English')
    expect(result.beats.join(' ')).toContain('local-first note taking')
    expect(result.beats[1]).toContain('input')
    expect(result.beats[2]).toContain('limitation')
  })
})

describe('scoreScript', () => {
  it('returns bounded dimensions and an average', () => {
    const result = scoreScript('Why does this AI tool matter? Show how it works with one example. You can use it to get a faster first draft.')
    expect(result.hook).toBeGreaterThanOrEqual(1)
    expect(result.hook).toBeLessThanOrEqual(10)
    expect(result.total).toBeGreaterThanOrEqual(1)
    expect(result.total).toBeLessThanOrEqual(10)
    expect(result.note).toBeTruthy()
  })

  it('handles blank input with a useful note', () => {
    expect(scoreScript('').note).toContain('example')
  })
})

