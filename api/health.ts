const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite'

export default {
  fetch(): Response {
    return Response.json({ aiConfigured: Boolean(process.env.GEMINI_API_KEY), model })
  },
}

