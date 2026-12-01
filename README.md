# LinguaPulse Voice

[Buka aplikasi lengkap](https://asaddin02.github.io/lingua-pulse-voice/) langsung di browser. Versi publik memakai halaman latihan dan logika penilaian yang sama dengan aplikasi Next.js. SQLite berjalan di browser dan IndexedDB menyimpan progres per browser. Gunakan menu Profile & Backup untuk memindahkan progres ke perangkat lain. Tutor Gemini menggunakan kunci pribadi jika diaktifkan.

**Mulai di Ruang belajar.** Tekan **Mulai pelajaran pertama** atau **Lanjutkan belajar** untuk mengikuti urutan. Untuk langsung mendengarkan dan merekam ucapan, pilih **Mulai bicara**. Di bawahnya, pilih level A1–C2 atau cari topik atau nomor tahap. Di **Pengaturan → Belajar**, opsi **Buka semua materi** aktif sejak awal. Aktifkan **Nyawa tak terbatas** untuk berlatih tanpa jeda setelah salah menjawab. Nilai, pencapaian, dan progres tetap berasal dari hasil latihanmu.

**Dengarkan contoh sebelum menyimpan.** Lewat **Pilih suara** di beranda atau **Pengaturan → Suara**, coba **Rekaman studio**, aksen **Amerika Serikat**, dan tempo **0,95×**. Untuk menirukan suku kata, pilih **0,8×**. Bank bicara publik memakai rekaman Piper untuk contoh beraksen AS. Pilih **Suara perangkat** untuk mencoba suara lain yang terpasang. Pilihan otomatis mengutamakan nama suara Natural, Neural, Premium, atau Enhanced jika tersedia. **Dengarkan contoh** menampilkan sumber pemutaran yang digunakan.

**Perlu unduh Whisper?** Untuk mendengar contoh, cukup putar rekaman studio. Whisper mengubah ucapan mikrofon menjadi teks. Jika ingin transkripsi offline di pelajaran dan tutor, buka **Suara → Mikrofon & transkripsi (opsional)**, pilih **Whisper di perangkat**, lalu unduh model sekali saat online.

**Fitur tambahan.** Untuk percakapan Gemini, umpan balik AI, dan soal tambahan, isi **Pengaturan → Tutor AI** dengan kunci pribadi. Untuk Kokoro atau Whisper yang di-host sendiri, lihat [panduan server suara](services/speech-engine/README.md), pilih mesin server di **Suara**, lalu isi alamatnya. Server harus dapat dijangkau dari browser. Untuk GitHub Pages, tambahkan asal `https://asaddin02.github.io` ke konfigurasi CORS server dan gunakan koneksi yang diizinkan browser. Latihan bicara mandiri memakai pengenal browser di Pages atau Whisper di Codespaces. Pilihan mesin transkripsi di Pengaturan berlaku pada pelajaran dan tutor.

[Buka latihan bicara](https://asaddin02.github.io/lingua-pulse-voice/practice/index.html) untuk berlatih dengan 1.000 kalimat dari kurikulum. Klik **Lihat arti**, dengarkan contoh normal atau pelan, lalu rekam dan putar ulang suaramu. Koreksi kata mengikuti transkrip. Petunjuk volume dan jeda menggunakan audio rekaman. Pada GitHub Pages, transkripsi memerlukan pengenal suara browser dan dapat memakai layanan penyedia browser. Jika tidak tersedia, perekaman dan pemutaran ulang tetap tersedia.

GitHub Actions menyiapkan audio MP3 dengan Piper memakai suara [LJ Speech](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/medium) dan terjemahan mesin dari [paket Argos Inggris–Indonesia](https://github.com/argosopentech/argospm-index). Browser mengambil audio ketika diperlukan. Rekaman pengguna tidak dipublikasikan ke repositori.

[Aplikasi lengkap di Codespaces](https://codespaces.new/asaddin02/lingua-pulse-voice) menyediakan kurikulum, progres SQLite, dan Whisper CPU untuk latihan berbicara di menu **Latihan bicara**. Biarkan port 3000 tetap privat. Setelah instalasi, buka port 3000 di tab browser untuk mengizinkan mikrofon. Hentikan Codespace setelah digunakan agar waktu komputasi berhenti. Penyimpanan memakai kuota selama Codespace masih ada. [Kuota GitHub Codespaces](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)

# LinguaPulse

> **Release Status:** **Public Beta (`v2.0-beta`)** — Core offline curriculum, deterministic grading, exam practice banks, and automated quality audits are complete and verified. See [AUDIT.md](AUDIT.md) for full verification outputs and [SECURITY.md](SECURITY.md) for runtime upgrade notes.

An **offline-first, deterministic** English learning and exam-practice web application built with Next.js 14, TypeScript, SQLite (`better-sqlite3`), and Drizzle ORM, with **optional** local neural speech engines and opt-in Gemini AI coaching.

## Curriculum & Exam Bank Stats

The entire core learning loop works with **no API key and no network connection**:

- **500 authored CEFR+ stages** (`A1` through `C2+`, Unit 1 to Unit 6, including Stage 500 Grand Finale — 100% authored, zero template scripts).
- **6,403 exercises** across **10 deterministic exercise types**: `word_bank`, `fill_blank`, `match_pairs`, `error_spotter`, `listen_type`, `speak_phrase` (local **Match Check**), `translation_mcq` (ID↔EN), `reorder_dialogue`, `minimal_pair_listening`, and `dialogue_choice`.
- **2,967 vocabulary items** with English definitions and optional Indonesian glosses (`0` placeholder glosses or definitions).
- **36 exam-style practice banks** covering CEFR, IELTS-style, TOEFL-style, TOEIC-style, Cambridge-style (B1 PET → C2 CPE), PTE-style, DET-style, Oxford Placement, Technical/Aviation, Startup Pitch, and C2 Prosody:
  - **828 unique MCQs** (`0%` cross-test overlap)
  - **296 speaking prompts**
  - **56 writing prompts** (`44` distinct)
  - **Forms A / B / C** rotation and a **transparent score conversion table** clearly labeled `Estimated - not an official score`
- **SM-2 Spaced Repetition** powering the Mistake Vault due-review sessions.
- **Phoneme Lab** with 48 static minimal pairs (IPA, mouth-position guides, example sentences) and deterministic listening discrimination drills.
- **Adaptive Placement Test** using a fixed 66-item CEFR MCQ bank and staircase algorithm.
- **Gamified Practice Systems**: timezone-aware streaks with streak freezes, 30-minute heart regeneration, gems/XP/boosts, deterministic daily quests, 34 JSON-defined achievements, crowns/timed no-hint Legendary replay, and a **Practice League** with clearly labeled local simulated bot rivals.
- **Multi-Profile Local SQLite Storage** with profile switching and JSON progress export/import.
- **PWA Support** (`public/manifest.json` + `public/sw.js`) caching assets and stage/test data for offline use.

## 3 Speech & Audio Tiers

LinguaPulse separates speech synthesis, transcription, and pronunciation analysis into three progressive tiers so learners can start immediately and scale up locally:

1. **Tier 1 — Zero-Setup Built-in Web Speech API**: Uses the browser's built-in `speechSynthesis` and `SpeechRecognition` APIs out of the box for listening drills and `speak_phrase` Match Check — no downloads, no backend services, and no API keys required.
2. **Tier 2 — Offline Browser Whisper via Transformers.js**: Runs client-side Whisper ASR directly in the browser via Hugging Face Transformers.js for private, offline speech-to-text transcription when higher accuracy or browser-independent recognition is desired.
3. **Tier 3 — Optional Local Neural Speech Engine (`services/speech-engine/`)**: Self-hosted local speech stack combining **Kokoro-82M TTS**, **Faster-Whisper** ASR, **Phoneme GOP (Goodness of Pronunciation) Scoring**, and **Pipecat Voice Tutor** for studio-grade local audio synthesis, phoneme-level scoring, and real-time voice practice.

## Optional AI Features (Badged `Needs API key`)

Cloud AI is strictly opt-in and never blocks the core learning loop. Setting `GEMINI_API_KEY` in `.env.local` (or entering a key in Settings) unlocks four explicitly badged features:

1. Open-ended acoustic pronunciation coaching on recorded audio (`/api/analyze-speech`).
2. Rubric-based writing and speaking range estimates in exam practice (`/api/tests/[id]`).
3. Free-form conversation in AI Live Tutor (`/api/live-tutor`).
4. Explicit **"AI Extra Practice"** bonus exercises on any stage (`/api/stage/[id]/generate`).

When no key is configured, all AI endpoints return HTTP `503` with a friendly `"Needs API key"` message while every core feature continues working offline.

## Privacy & Local Architecture Disclosure

- **Local API Key Storage**: The optional `GEMINI_API_KEY` is stored strictly locally — either in your browser's `localStorage` (when entered via Settings) or in `.env.local` (gitignored).
- **Opt-In Cloud Transmission**: Learner audio and text are sent to Google Gemini **only** when you explicitly trigger an optional AI feature badged `Needs API key`. All core lessons, SRS reviews, phoneme drills, and deterministic exam MCQ scoring run locally.
- **Local Exam Answer Keys**: Exam answer keys are shipped locally in JSON (`content/tests/*.json`) to enable 100% offline deterministic scoring. This architecture is appropriate for **personal local study**, not for proctored or high-stakes exams.

## Non-Affiliation Trademark Disclaimer

LinguaPulse is an independent open-source project and is **not affiliated with, endorsed by, or officially connected to** Duolingo, ELSA Speak, IELTS (British Council / IDP / Cambridge), TOEFL / TOEIC (ETS), Cambridge Assessment English, Pearson PTE, or Oxford University Press. All exam practice banks are original study materials, and all converted scores are clearly labeled **`Estimated - not an official score`**.

## Quick Start

```bash
npm install
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` — Start development server
- `npm run build` / `npm start` — Production build and server
- `npm run db:seed` — Initialize SQLite database (`local.db`) with 500 stages and 36 exam banks
- `npm run content:validate` — Run Zod + CEFR-J/Octanove wordlist + deduplication validator (`-- --strict-all` enforces all 500 stages & 36 tests)
- `npm run content:audit` — Run full curriculum and exam-bank quality audit (glosses, skeletons, mixes, cross-test overlap)
- `npm run content:generate` — Dev-time resumable batched Gemini generator + second-pass verifier
- `npm run audio:generate` — Optional dev-time TTS pre-renderer (`public/audio/` + `manifest.json`)
- `npm test` — Run Vitest unit tests (grading, SM-2 SRS, timezone streaks, hearts regen, placement, Practice League, content validation)
- `npm run test:e2e` — Run Playwright offline & no-API-key E2E smoke tests

## Documentation, Security & Licensing

- **Code License**: [MIT License](LICENSE) (2026 LinguaPulse Contributors).
- **Third-Party Notices & Wordlists**: See [NOTICE](NOTICE) for full attributions, including:
  - `content/wordlists/cefrj-vocabulary-profile-1.5.csv`: **CEFR-J Wordlist Version 1.5**, compiled by Yukio Tono, Tono Laboratory, Tokyo University of Foreign Studies (TUFS), via [openlanguageprofiles/olp-en-cefrj](https://github.com/openlanguageprofiles/olp-en-cefrj) — used with attribution (not CC BY-SA).
  - `content/wordlists/octanove-vocabulary-profile-c1c2-1.0.csv`: **Octanove Labs C1/C2 Vocabulary Profile Version 1.0**, licensed under **CC BY-SA 4.0**.
- **Contributing**: See [CONTRIBUTING.md](CONTRIBUTING.md) for authoring standards and pre-PR checks.
- **Security**: See [SECURITY.md](SECURITY.md) for responsible disclosure and Node/Next.js dependency notes.
