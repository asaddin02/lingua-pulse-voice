# Contributing to LinguaPulse

Thank you for your interest in contributing to **LinguaPulse**! This guide covers our content authoring rules, code quality standards, and required checks before opening a pull request.

## Content Authoring Standards

LinguaPulse ships a **100% authored** curriculum (`500` CEFR+ stages, `6,403` exercises, `2,967` vocabulary items, and `36` exam-style practice banks). To preserve pedagogical quality, every content contribution must follow these strict rules:

1. **No Template Scripts or Boilerplate Generation**:
   - Do **not** use mass-templating scripts, Mad-Libs-style slot fillers, or repetitive sentence skeletons to generate stages or exam items.
   - All stage files (`content/stages/0001.json`–`0500.json`) must carry `"contentStatus": "authored"` with natural, idiomatic English sentences tailored to the stage's CEFR level and grammar `focusTag`.
2. **Zero Placeholder Glosses or Definitions**:
   - Every vocabulary item must include an accurate English definition and a natural, non-placeholder Indonesian gloss (`0%` placeholder rate enforced by `content:audit`).
   - Avoid mixed-language prompts, meta-sentences (e.g., *"This sentence practices..."*), or absurd/throwaway distractors.
3. **Stage-Type Exercise Mixes**:
   - Respect the distinct deterministic exercise mixes per `stageType`:
     - `lesson` (12 exercises): `word_bank`, `fill_blank`, `match_pairs`, `error_spotter`, `listen_type`, `speak_phrase`, `translation_mcq`, `reorder_dialogue`
     - `speaking_drill` (12 exercises): `listen_type`, `minimal_pair_listening`, `reorder_dialogue`, `speak_phrase`
     - `boss_roleplay` (6 exercises): `dialogue_choice`, `speak_phrase`
4. **Exam-Style Practice Banks (`content/tests/01.json`–`36.json`)**:
   - Keep `0%` cross-test MCQ overlap across all 36 banks.
   - Match speaking and writing prompts strictly to each exam family's format (for example, do not reuse IELTS Part 2 cue cards in TOEIC, TOEFL, PTE, or Cambridge banks).
   - Never claim official certification; all converted scores must remain labeled `"Estimated - not an official score"`.
5. **Licensing & Attribution**:
   - Do not introduce copyrighted test questions from official exam publishers (IELTS, ETS/TOEFL/TOEIC, Cambridge, Pearson, Oxford, Duolingo, etc.).
   - Preserve attributions in `NOTICE` for CEFR-J v1.5 and Octanove Labs C1/C2 v1.0 (CC BY-SA 4.0).

## Required Checks Before Opening a Pull Request

Before submitting any PR, run all four verification commands locally from the repository root and confirm they pass with zero errors:

```bash
npm run content:validate
npm run content:audit
npm test
npx tsc --noEmit
```

For changes affecting UI, routing, or API handlers, also verify an offline production build with no API key configured:

```bash
GEMINI_API_KEY="" npm run build
```

## Pull Request Process

1. Fork the repository and create a focused feature or fix branch (`git checkout -b fix/stage-120-gloss`).
2. Make your changes and add/update unit tests in `tests/` when modifying grading, SRS, placement, or validation logic.
3. Run the required checks listed above (`content:validate`, `content:audit`, `npm test`, `tsc --noEmit`).
4. Open a pull request with a concise summary of what changed and why.

By contributing to LinguaPulse, you agree that your code contributions will be licensed under the repository's [MIT License](LICENSE).
