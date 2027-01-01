# Stitch

Combine screenshots into one image. Everything runs in your browser.

## Run (Node 20.9 or newer)
    npm install
    npm run dev      # http://localhost:3000

## Deploy
Push to GitHub and import the repo at vercel.com/new. No settings needed.

## Add a background type
Add its id to `BackgroundId` and an entry to `BACKGROUNDS` in `lib/stitch.ts`. Patterns live in `lib/patterns.ts` (seeded, so they redraw identically).

## Themes
Two named themes, Light table and Darkroom, plus System. A theme is one block of CSS variables in `app/globals.css`; add a block and a line in `THEMES` in `app/page.tsx` to add another.

## Shortcuts
[ toggles the controls panel. Ctrl/Cmd V paste, O open files, Ctrl/Cmd S save PNG, Ctrl/Cmd Enter copy. Drag the dashed seams on the preview (or focus one and use arrow keys) to set the gap.

## Quality checks
    npm run lint       # ESLint (Next.js core-web-vitals + TypeScript rules)
    npm run typecheck  # tsc
    npm test           # Playwright end-to-end tests (builds and serves the app)

CI (`.github/workflows/ci.yml`) runs all three on every push and pull request.
Security headers, including a Content-Security-Policy, are set in `next.config.ts`.
TypeScript is pinned to 6.0.3 because `eslint-config-next` does not yet support TypeScript 7; revisit when it does.

## Social preview
`app/opengraph-image.tsx` and `app/twitter-image.tsx` generate the 1200×630 card shown when the link is pasted. Link previews need an absolute URL: Vercel sets it automatically from the production domain, otherwise set `NEXT_PUBLIC_SITE_URL=https://your-domain.com`.

## Sample images
`public/samples/*.svg` feed the hero animation and the "Try sample images" button. Replace them with your own screenshots (keep a 9:16 shape for the animation) and update `lib/samples.ts`.

![Stitch screenshot](docs/screenshot.png)

**Try it:** https://supastitch.vercel.app/