export type Trend = {
  id: string
  title: string
  category: string
  signal: string
  source: string
  momentum: number
  angle: string
  color: string
}

export const trends: Trend[] = [
  { id: 'agents', title: 'AI agents that do real work', category: 'AI tools', signal: 'Creator demos are driving conversation', source: 'Sample topic', momentum: 92, angle: 'Show one useful task from start to finish', color: 'violet' },
  { id: 'local-ai', title: 'Running AI on your own laptop', category: 'AI tools', signal: 'New small models make this easier to try', source: 'Sample topic', momentum: 84, angle: 'Compare a local model with a cloud chatbot', color: 'mint' },
  { id: 'voice', title: 'AI voice cloning and consent', category: 'Responsible AI', signal: 'A timely debate about trust and disclosure', source: 'Sample topic', momentum: 78, angle: 'Explain how to spot a synthetic voice', color: 'peach' },
  { id: 'multimodal', title: 'One prompt, many media formats', category: 'AI tools', signal: 'People are testing image, audio and video workflows', source: 'Sample topic', momentum: 73, angle: 'Turn one idea into a short content package', color: 'blue' },
]

export const templates = [
  { id: 'myth', name: 'Myth → Reality', type: 'Explainer', duration: '35 sec', score: '4.8', hook: 'Everyone says {myth}. Here is what actually happens.', beats: ['Name the common belief', 'Show a simple counterexample', 'Give one practical takeaway'] },
  { id: 'three', name: '3 things to know', type: 'Quick list', duration: '30 sec', score: '4.6', hook: 'Before you try {topic}, remember these 3 things.', beats: ['Set up the topic', 'Share three concise points', 'End with the best next step'] },
  { id: 'demo', name: 'Tiny demo', type: 'How-to', duration: '40 sec', score: '4.9', hook: 'I tested {topic} so you can see what it really does.', beats: ['Show the result first', 'Walk through one step', 'Say who should use it'] },
]

export type Script = { hook: string; beats: string[]; cta: string; hashtags: string[] }

export function generateScript(topic: string, tone: string, language: string): Script {
  const clean = topic.trim() || 'AI tools'
  const hinglish = language === 'Hinglish'
  const hooks: Record<string, { en: string; hi: string }> = {
    Curious: { en: `Is ${clean} actually useful? Let’s find out in 30 seconds.`, hi: `Kya ${clean} waqai itna useful hai? 30 seconds mein test karte hain.` },
    Confident: { en: `Here’s the simplest way to understand ${clean}.`, hi: `${clean} ko samajhne ka sabse simple tareeka yeh hai.` },
    Playful: { en: `I put ${clean} to work. Here’s the plot twist.`, hi: `${clean} ko test kiya — result ne thoda surprise kar diya.` },
    Friendly: { en: `Let’s make ${clean} easy to understand, one step at a time.`, hi: `Chalo ${clean} ko simple example se samajhte hain.` },
  }
  const hook = hooks[tone] ?? hooks.Curious
  return {
    hook: hinglish ? hook.hi : hook.en,
    beats: hinglish
      ? [`Pehle dekho yeh problem solve karne ka claim karta hai: ${clean}.`, 'Ek simple example ke saath iska main idea samjho.', 'Best use case yeh hai — aur yahan human judgment abhi bhi zaroori hai.']
      : [`Start with the problem ${clean} claims to solve.`, 'Use one simple example to explain how it works.', 'Here is where it helps — and where human judgment still matters.'],
    cta: hinglish ? 'Aise aur practical AI explainers ke liye follow karo.' : 'Follow for more practical AI explainers.',
    hashtags: ['#AITools', '#TechExplained', '#Shorts'],
  }
}

export type Score = { hook: number; clarity: number; visual: number; audience: number; total: number; note: string }

export function scoreScript(text: string): Score {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lower = text.toLowerCase()
  const hook = Math.min(10, Math.max(2, 5 + (/[?!]/.test(text) ? 1 : 0) + (/(you|your|kya|why|how|secret|tested|imagine)/i.test(text) ? 2 : 0) - (words.length < 5 ? 1 : 0)))
  const clarity = Math.min(10, Math.max(2, 8 - Math.floor(Math.max(0, words.length - 100) / 35) - (/[;]{2,}/.test(text) ? 1 : 0)))
  const visual = Math.min(10, 4 + (/(show|screen|look|demo|example|imagine|dekho|visual)/i.test(lower) ? 3 : 0) + (/(first|step|before|after|compare)/i.test(lower) ? 2 : 0))
  const audience = Math.min(10, 5 + (/(ai|tool|tech|model|app|creator|student|beginner)/i.test(lower) ? 3 : 0) + (/(you|your|tum|aap)/i.test(lower) ? 1 : 0))
  return { hook, clarity, visual, audience, total: Math.round((hook + clarity + visual + audience) / 4 * 10) / 10, note: words.length < 25 ? 'Add one concrete example to make the idea more useful.' : 'Good foundation. Read it aloud and trim any line that feels unnatural.' }
}

