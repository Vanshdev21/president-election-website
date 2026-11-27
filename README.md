# Vote VANSH — Advanced Tech Club / Robotics · NIU Club Elections 2026

Cyberpunk campaign site built with **Next.js 15 (App Router)**. No UI libraries — every animation is hand-written CSS + a tiny JS effects layer.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Deploy free on Vercel: push this folder to GitHub → import at vercel.com → Deploy.

## Edit the content
All text (roadmap, explore tracks, problems, perks, countdown end time) is in `components/content.ts`.
Campaign end time is `CANDIDATE.campaignEnds` (Sat 28 Nov 2026, 11:59 PM IST).

## What's inside
- Boot-sequence intro, matrix rain, scanlines, film grain, cursor glow, scroll progress bar
- Glitch name, typing hero terminal, rotating "Learn. Build. Hack. Create. Repeat."
- Live campaign countdown
- **The Problem**: animated campus "lab scanner" that ends in `ERROR 404 — TECH_LAB NOT FOUND`
- **Mission LAB_INIT()**: 5-step plan to get a real tech lab
- 6 "What we'll explore" cards with 3D tilt + rotating neon borders
- Interactive terminal (`help`, `manifesto`, `lab`, `sudo make-lab`, `vote`, easter eggs)
- Confetti vote button

Files: `app/page.tsx` (layout), `app/globals.css` (all styling/animation), `components/effects.js` (interactions).
# president-election-website
