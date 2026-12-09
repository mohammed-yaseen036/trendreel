export const templates = [
  { id: 'myth', name: 'Myth → Reality', type: 'Explainer', duration: '35 sec', score: '4.8', hook: 'Everyone says {myth}. Here is what actually happens.', beats: ['Name the common belief', 'Show a simple counterexample', 'Give one practical takeaway'] },
  { id: 'three', name: '3 things to know', type: 'Quick list', duration: '30 sec', score: '4.6', hook: 'Before you try {topic}, remember these 3 things.', beats: ['Set up the topic', 'Share three concise points', 'End with the best next step'] },
  { id: 'demo', name: 'Tiny demo', type: 'How-to', duration: '40 sec', score: '4.9', hook: 'I tested {topic} so you can see what it really does.', beats: ['Show the result first', 'Walk through one step', 'Say who should use it'] },
]

export type Script = { hook: string; beats: string[]; cta: string; hashtags: string[] }

export function generateScript(topic: string, tone: string, language: string): Script {
  const clean = topic.trim() || 'AI tools'
  const hinglish = language === 'Hinglish'
  const subject = clean.replace(/[.!?]+$/, '')
  const concise = subject.length > 72 ? `${subject.slice(0, 69).trimEnd()}…` : subject
  const hooks: Record<string, { en: string; hi: string }> = {
    Curious: { en: `Everyone is talking about ${concise}. What does it actually change?`, hi: `${concise} ki itni baat kyun ho rahi hai? Asal mein badalta kya hai?` },
    Confident: { en: `In 30 seconds, here’s what you need to know about ${concise}.`, hi: `${concise} ke baare mein 30 seconds mein yeh samajhna zaroori hai.` },
    Playful: { en: `I gave ${concise} the beginner test. Here’s what I found.`, hi: `${concise} ko beginner test diya — dekho kya samajh aaya.` },
    Friendly: { en: `Let’s break ${concise} down with one everyday example.`, hi: `Chalo ${concise} ko ek rozmarra ke example se samajhte hain.` },
  }
  const hook = hooks[tone] ?? hooks.Curious
  const word = concise.toLowerCase()
  const angle = hinglish
    ? [`Pehle simple sawaal: ${word} kis problem ko solve karne ka claim karta hai?`, `Isse ek rozmarra ke kaam se jodo: input kya hai, aur useful result kaisa dikhega?`, 'Ek chhota demo ya apna example dikhakar fayda aur limitation dono samjhao.']
    : [`Start with the problem ${word} claims to solve. Name who feels that problem.`, `Make it concrete: show the input, then the useful result a beginner should expect.`, 'Use a quick demo or personal example, then name one limitation to keep the claim honest.']
  return {
    hook: hinglish ? hook.hi : hook.en,
    beats: angle,
    cta: hinglish ? 'Aise aur practical AI explainers ke liye follow karo.' : 'Follow for more practical AI explainers.',
    hashtags: ['#AITools', '#TechExplained', '#Shorts'],
  }
}

export type Score = { hook: number; clarity: number; visual: number; audience: number; total: number; note: string; reasons?: string[]; provider?: string }

export function scoreScript(text: string): Score {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lower = text.toLowerCase()
  const hook = Math.min(10, Math.max(2, 5 + (/[?!]/.test(text) ? 1 : 0) + (/(you|your|kya|why|how|secret|tested|imagine)/i.test(text) ? 2 : 0) - (words.length < 5 ? 1 : 0)))
  const clarity = Math.min(10, Math.max(2, 8 - Math.floor(Math.max(0, words.length - 100) / 35) - (/[;]{2,}/.test(text) ? 1 : 0)))
  const visual = Math.min(10, 4 + (/(show|screen|look|demo|example|imagine|dekho|visual)/i.test(lower) ? 3 : 0) + (/(first|step|before|after|compare)/i.test(lower) ? 2 : 0))
  const audience = Math.min(10, 5 + (/(ai|tool|tech|model|app|creator|student|beginner)/i.test(lower) ? 3 : 0) + (/(you|your|tum|aap)/i.test(lower) ? 1 : 0))
  return { hook, clarity, visual, audience, total: Math.round((hook + clarity + visual + audience) / 4 * 10) / 10, note: words.length < 25 ? 'Add one concrete example to make the idea more useful.' : 'Good foundation. Read it aloud and trim any line that feels unnatural.' }
}


