type ScriptPayload = { hook: string; beats: string[]; cta: string; hashtags: string[] }
const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite'

const schema = {
  type: 'OBJECT',
  properties: {
    hook: { type: 'STRING' },
    beats: { type: 'ARRAY', items: { type: 'STRING' } },
    cta: { type: 'STRING' },
    hashtags: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['hook', 'beats', 'cta', 'hashtags'],
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: { Allow: 'POST' } })
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return Response.json({ error: 'AI generation is not configured yet. Connect a Gemini API key to enable it.' }, { status: 503 })

    let input: { topic?: string; tone?: string; language?: string }
    try { input = await request.json() as typeof input } catch { return Response.json({ error: 'Send a valid JSON request.' }, { status: 400 }) }
    const topic = typeof input.topic === 'string' ? input.topic.trim().slice(0, 400) : ''
    const tone = typeof input.tone === 'string' && ['Curious', 'Confident', 'Playful', 'Friendly'].includes(input.tone) ? input.tone : 'Curious'
    const language = input.language === 'English' ? 'English' : 'Hinglish'
    if (!topic) return Response.json({ error: 'Add a topic before generating a script.' }, { status: 400 })

    const prompt = [
      'Create an original 30 to 45 second YouTube Short script for a creator explaining AI and technology to beginners.',
      `Topic: ${topic}`,
      `Tone: ${tone}`,
      `Language: ${language}`,
      'Return a spoken hook, exactly three concise story beats, one natural call to action, and three relevant hashtags.',
      'Be accurate, avoid unsupported claims, and use a concrete visual example when useful.',
    ].join('\n')

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.7, maxOutputTokens: 500 },
        }),
        signal: AbortSignal.timeout(25000),
      })
      if (!response.ok) return Response.json({ error: response.status === 429 ? 'AI request limit reached. Try again later.' : 'The AI provider could not complete this request.' }, { status: response.status === 429 ? 429 : 502 })
      const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }
      const raw = body.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || ''
      const result = JSON.parse(raw) as ScriptPayload
      if (typeof result.hook !== 'string' || !Array.isArray(result.beats) || result.beats.length !== 3 || typeof result.cta !== 'string' || !Array.isArray(result.hashtags)) {
        return Response.json({ error: 'The AI provider returned an invalid script. Please try again.' }, { status: 502 })
      }
      return Response.json({ ...result, provider: 'Gemini', model })
    } catch {
      return Response.json({ error: 'The AI provider is temporarily unavailable.' }, { status: 502 })
    }
  },
}

