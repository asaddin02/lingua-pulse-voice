# LinguaPulse Hybrid (v2.0-beta) — Final Quality & Verification Audit

**Date:** 2026-12-01  
**Runtime:** Node `v18.20.4`, Next.js `14.2.35`, SQLite (`better-sqlite3`), Drizzle ORM  
**Verification Mode:** `GEMINI_API_KEY=""` (offline-first, external network blocked in E2E)

---

## 1. Summary of Completed Fixes & Upgrades

- **Answer-Index Shuffling & Anti-Bias Gate:** Deterministically balanced option positions across all `2,979` 4-option stage MCQs (max index share `25.4%`), `828` exam MCQs (max index share `25.0%`), and `66` placement MCQs (max index share `25.8%`), plus runtime `src/lib/shuffle.ts` and an automated `<= 35%` anti-bias gate in `scripts/audit-quality.ts`.
- **Exam Writing Uniqueness:** Replaced duplicate prompts in Test 18 (`TOEFL-WRT-DISC`) and Test 32 (`DET-ADAPT`) -> **56/56 unique writing prompts** across all 36 tests, enforced by `scripts/audit-quality.ts`.
- **Boss Roleplay Distractor Polish:** Upgraded comical/absurd `dialogue_choice` distractors across Units 1–6 (including Stage 120 and Stage 210) to plausible pragmatic/register/grammar distractors.
- **3-Tier Speech & Pronunciation Architecture:**
  1. Built-in zero-setup Web Speech API (`SpeechRecognition` + `speechSynthesis`)
  2. Browser-side **Offline Whisper STT** (`@huggingface/transformers`, lazy-loaded on demand in `src/lib/whisper-browser.ts`)
  3. Optional Dockerized **Local Neural Speech Engine** (`services/speech-engine/` — Kokoro-82M / Piper TTS, Faster-Whisper, acoustic phoneme-level GOP scorer, and Pipecat real-time voice tutor blueprint) wired into `src/lib/audio-player.ts` and `src/app/api/analyze-speech/route.ts`.
- **GitHub Readiness:** Added `LICENSE` (MIT), `NOTICE`, `SECURITY.md`, `CONTRIBUTING.md`, `.github/workflows/ci.yml`, updated `package.json`, and updated `README.md` with accurate metrics, trademark non-affiliation disclaimer, privacy disclosure, and local answer-key note.

---

## 2. Verbatim Command Outputs (`GEMINI_API_KEY=""`)

### `npm run content:validate`
```text
=== LinguaPulse Validator v2 Report ===
CEFR-J + Octanove Wordlist entries: 9265
Stages validated: 500
Total exercises validated: 6403
Exam banks validated: 36
Errors: 0
Validator v2 PASSED with 0 errors.
```

### `npm run content:audit` (Unscoped — Full Bank + Anti-Bias & Writing Gates)
```text
=== LinguaPulse Quality Audit Report ===
Stages scanned:                500
Vocab items scanned:           2967
Placeholder/bad ID glosses:    0 (0%)
Placeholder EN definitions:    0
Distinct grammarFormula:       43
Stages with valid focusTag:    500/500
Focus-matched formula:         500/500
Lesson stages >=6 pattern hit: 300/300
Sentence skeleton ratio:       4899/4900 (100%)
Max skeleton repeat:           2 ("i have had a <VOCAB> <VOCAB> for three days")
Mixed-language prompts:        0
Meta sentences:                0
Absurd distractors:            0
Stage MCQ max index share:     25.4% (<= 35% required)
Distinct mixes by stageType:   YES
  - lesson: error_spotter:1,fill_blank:2,listen_type:1,match_pairs:1,reorder_dialogue:1,speak_phrase:1,translation_mcq:2,word_bank:3
  - speaking_drill: listen_type:2,minimal_pair_listening:2,reorder_dialogue:2,speak_phrase:6
  - boss_roleplay: dialogue_choice:5,speak_phrase:1
Exam tests scanned:            36
Distinct exam MCQs total:      828
Distinct exam speaking total:  296
Distinct exam writing total:   56
Max cross-test overlap:        0%
Exam MCQ max index share:      25% (<= 35% required)
Placement max index share:     25.8% (<= 35% required)
Unique writing prompts:        56/56

FULL QUALITY AUDIT PASSED.
```

### `npx tsc --noEmit`, `npm test`, `npm run build`, & Playwright E2E
```text
 ✓ tests/unit/validator-v2.test.ts (11 tests)
 ✓ tests/unit/core.test.ts (14 tests)
 Test Files  2 passed (2) | Tests  25 passed (25)

 ▲ Next.js 14.2.35 — ✓ Compiled successfully — ✓ Generating static pages (16/16)

 ✓ 1 smoke.spec.ts:19:7 › answers Stage 1 correctly from the answer key (3.6s)
 ✓ 2 smoke.spec.ts:100:7 › wrong answer costs a heart, 0 hearts blocks UI & server 403 (2.5s)
 ✓ 3 smoke.spec.ts:156:7 › scores Exam 32 offline & AI endpoints return 503 (1.6s)
 3 passed (8.5s)
```
