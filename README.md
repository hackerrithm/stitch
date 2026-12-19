# Stitch

Combine screenshots into one image. Everything runs in your browser.

## Run (Node 20.9 or newer)
    npm install
    npm run dev      # http://localhost:3000

## Deploy
Push to GitHub and import the repo at vercel.com/new. No settings needed.

## Add a background type
Add its id to `BackgroundId` and an entry to `BACKGROUNDS` in `lib/stitch.ts`.

## Themes
Two named themes, Light table and Darkroom, plus System. A theme is one block of CSS variables in `app/globals.css`; add a block and a line in `THEMES` in `app/page.tsx` to add another.

## Shortcuts
Ctrl/Cmd V paste, O open files, Ctrl/Cmd S save PNG, Ctrl/Cmd Enter copy. Drag the dashed seams on the preview (or focus one and use arrow keys) to set the gap.
