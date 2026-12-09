# TrendReel

TrendReel is a short-form creator studio prototype for AI and tech explainers. It helps a creator explore sample topic signals, draft a short script, score it with transparent local heuristics, and save drafts in the current browser.

Live demo: https://trendreel-pi.vercel.app/

## Current scope

- Responsive creator dashboard and navigation
- Clearly labeled sample trend topics with script handoff
- Script and hook generator with Hinglish or English output and tone choices
- Local heuristic score for hook, clarity, visual potential, and audience fit
- Story template library with category filters
- Draft saving in browser `localStorage`
- SEO metadata, accessible labels, and Vercel single-page app routing

This release does not connect to trend APIs, an LLM provider, a database, authentication, video rendering, or YouTube publishing. Sample momentum values are illustrative. Generated text and scores are produced in the browser and are not sent to an AI service.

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

The app is a static Vite site. Import this folder into Vercel, or run `npx vercel --prod` after authenticating with Vercel. No environment variables are required. `vercel.json` provides the SPA fallback and basic security headers.

## Next implementation steps

1. Add provenance-backed trend source adapters and timestamped collection.
2. Add a server-side generation provider, quota controls, and clear data-use disclosure.
3. Add accounts and a database only when cross-device saved drafts are needed.
4. Add video rendering and an approval queue after the script workflow is validated.

