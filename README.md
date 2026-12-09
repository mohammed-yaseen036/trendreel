# TrendReel

TrendReel is a short-form creator studio for exploring technology stories, shaping them into short scripts, and keeping drafts in the current browser.

Live demo: https://trendreel-pi.vercel.app/

## Current scope

- Responsive creator dashboard and navigation
- Live Hacker News top-story feed with source links, rank, points, and discussion counts
- Topic-aware local script draft with Hinglish or English output and tone choices
- Optional Gemini script generation and rubric scoring through server-side Vercel functions
- Local heuristic score for hook, clarity, visual potential, and audience fit when Gemini is not enabled
- Story template library with category filters
- Draft saving in browser `localStorage`
- SEO metadata, accessible labels, and Vercel single-page app routing

Trend rankings reflect Hacker News placement and engagement, not general social popularity or predicted virality. Drafts are saved in browser `localStorage`; there is no account sync. Gemini is optional and disabled until `GEMINI_API_KEY` is configured in Vercel. The app requires explicit consent before it sends a topic or script to Gemini. The key remains server-side.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm test
npm run lint
npm run build
```

## Deploy

Deploy this folder to Vercel after authenticating with `npx vercel`. Set `GEMINI_API_KEY` in the Vercel project to activate optional AI generation and scoring. `GEMINI_MODEL` can select a compatible Gemini model; the default is `gemini-3.1-flash-lite`. The `api/` directory contains Vercel functions, while `vercel.json` provides the SPA fallback and security headers.

## Next implementation steps

1. Add more independently sourced trend feeds and configurable topic filters.
2. Add rate limiting and per-user quotas if public AI use is enabled.
3. Add accounts and a database if cross-device saved drafts are needed.
4. Add video rendering and an approval queue after the script workflow is validated.

