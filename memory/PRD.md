# LinguaPulse Voice — PRD / working memory

## Original problem statement
Complete UI/UX and visual overhaul ("Fresh Pulse") of the existing LinguaPulse Voice app
(https://asaddin02.github.io/lingua-pulse-voice): fresh, playful, premium, intuitive, immersive;
anti-AI-slop; emerald/mint/aqua palette with purposeful gradients; coherent design system;
redesign every screen; preserve ALL functionality, data, grading, audio/speech logic and API contracts.

## User choices
- Light AND dark themes, both fully designed
- Learning path as a winding journey per CEFR level
- Typeface: Plus Jakarta Sans (Instrument Serif kept as the accent face for English phrases)

## Architecture (existing, unchanged)
- Next.js 14 app at `/app` root (`src/app`), TypeScript, Tailwind, lucide-react
- SQLite (`better-sqlite3`, `local.db`) + Drizzle; API routes in `src/app/api/*`
- Static GitHub Pages build: `scripts/build-pages.mjs` (esbuild + in-browser SQLite) reusing the same pages + `globals.css`
- Standalone speaking studio: `public/practice/*` (vanilla JS)
- Preview-only glue (not part of the product): `/app/frontend/package.json` (runs `next dev` on :3000 with Node 20 at `/root/node20`),
  `/app/backend/server.py` (FastAPI proxy `/api/*` -> Next :3000)

## Design system (2026-12)
- Tokens: `src/app/globals.css` (`:root` / `.dark` CSS variables: colours, gradients, radii, shadows, easing)
- Tailwind remap: `tailwind.config.ts` (emerald-tinted `slate`, coral `rose`, `brand.*`, `bg-pulse*` gradients, 13px `text-xs`)
- Fonts self-hosted in `public/fonts` (`studio.css`)
- Reusable classes: `.button(.button-primary|-ink|-ghost)`, `.quiet-button`, `.text-link`, `.icon-button`, `.stat-pill`,
  `.panel`, `.lesson-card`, `.lesson-progress`, `.choice`, `.tile`, `.listen-button`, `.lesson-input`, `.speak-stage`,
  `.mic-button[data-state]`, `.wave-bars`, `.feedback(.retry)`, `.formula`, `.id-note`, `.vocab-card`, `.eyebrow`, `.home-greet`

## Implemented (2026-12-02)
- App shell: grouped sidebar, tablet icon rail (768–1099), mobile bottom tabs + drawer, sticky top bar with streak/hearts/gems
- Home: greeting, gradient continue card with level progress, daily goal ring, speaking card, shortcuts, level tabs with progress,
  winding path (8 lessons per section, done/current/open/locked states), search result list, level card
- Lesson: structured grammar sheet (formula, playable examples, Indonesian note), vocabulary cards with IPA + audio,
  exercise states (choices with correct/wrong marking, tiles), speaking stage with real mic states, constructive feedback,
  completion screen with accuracy, rewards and missed-answer recap (confetti only at >=80%)
- Speaking studio (`/practice`): redesigned, real capture state exposed via `body[data-state]`, dark mode support
- Review, Profile (per-level progress now shown), Quests/Shop/League, Phonemes header/chips, Tests masthead/chips, Live tutor controls
- Modals: Escape/backdrop dismissal + dialog roles for guidebook & placement
- Verified: `tsc --noEmit`, 25 vitest tests, voice node tests, `next build`, 3 existing Playwright e2e, pages build, testing agent iteration 1

## Known limitations
- `next lint` is not configured in the repo (interactive prompt), so no lint run
- Recording/microphone flows cannot be exercised in automation; visuals reflect real state but were not tested with real audio
- Recording meter in lessons / practice studio is a state indicator, not a live level meter (live tutor keeps its real level bars)
- Inner content of Tests detail, Phoneme drill, Live chat bubbles and the two modals is re-themed through tokens, not re-composed
- Much secondary copy is still English (pre-existing); only touched headings were localised

## Backlog
- P1: Re-compose exam room (`/tests/[id]`) and phoneme drill with the lesson components (`.choice`, `.feedback`)
- P1: Consistent Indonesian copy across secondary screens
- P2: Split `src/app/stage/[id]/page.tsx` into per-exercise components
- P2: Real input-level meter for lesson/practice recording
- P2: Remove unused `TopGamificationBar.tsx` and `dm-sans.ttf`
