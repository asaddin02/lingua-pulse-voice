# LinguaPulse Local Neural Speech Engine

Optional, 100% local speech microservice (`port 8100`) that upgrades LinguaPulse with ELSA/Duolingo-level neural TTS, offline Whisper STT, acoustic phoneme Goodness of Pronunciation (GOP) scoring, and a real-time Pipecat voice tutor—while keeping LinguaPulse's zero-setup offline default intact when this service is not running.

## Architecture & Endpoints

| Endpoint | Method | Purpose | Backends |
| --- | --- | --- | --- |
| `/health` | `GET` | Reports active backends (`kokoro_tts`, `piper_tts`, `faster_whisper`, `gop_phoneme_scorer`) | All |
| `/tts` | `POST` | Synthesizes natural WAV speech | **Kokoro-82M** (`kokoro` / `kokoro-onnx`) with automatic **Piper** (`piper-tts`) fallback |
| `/transcribe` | `POST` | Offline local speech-to-text with word timestamps | **faster-whisper** |
| `/pronunciation-score` | `POST` | Forced-alignment & acoustic phoneme GOP breakdown (`overallScore`, `words[].phonemes[]`, `prosodyTip`) | **Wav2Vec2 CTC GOP** (`facebook/wav2vec2-lv-60-espeak-cv-ft`), optional **MFA / Kaldi-GOP**, or Whisper alignment fallback |

## Quick Start

### Option A: Docker Compose (Recommended)

```bash
cd services/speech-engine
docker compose up --build -d
curl http://localhost:8100/health
```

### Option B: Local Python Virtual Environment

Requires Python 3.11+ and system `ffmpeg` + `espeak-ng`:

```bash
# macOS: brew install ffmpeg espeak-ng
# Ubuntu/Debian: sudo apt-get install -y ffmpeg espeak-ng libsndfile1

cd services/speech-engine
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

uvicorn app:app --host 0.0.0.0 --port 8100
```

## Wiring to LinguaPulse Next.js

LinguaPulse stays 100% functional offline with zero configuration. To enable the local neural speech engine:

1. Add to `.env.local` in the LinguaPulse root directory:
   ```bash
   LOCAL_SPEECH_ENGINE_URL=http://localhost:8100
   NEXT_PUBLIC_LOCAL_SPEECH_ENGINE_URL=http://localhost:8100
   ```
2. Restart `npm run dev`.
3. In **Pengaturan → Suara**, select **Server lokal · Kokoro / Piper** and press **Dengarkan contoh**. To transcribe recordings on the same server, select **Whisper di server lokal**. Save the settings. The client sends requests directly to the selected server. For a public Pages client, add its origin to the service’s `CORS_ORIGINS` and use a URL reachable from that browser.
   - `POST /api/analyze-speech` automatically proxies recorded audio to `${LOCAL_SPEECH_ENGINE_URL}/pronunciation-score` (or the per-request `x-local-speech-url` header) and returns the acoustic phoneme-level breakdown. When unset, it preserves the existing Gemini behavior (`503 Needs API key` if no Gemini key is configured).

## API Examples

```bash
# 1. Check active backends
curl http://localhost:8100/health

# 2. Synthesize natural neural TTS (WAV)
curl -X POST http://localhost:8100/tts \
  -H "Content-Type: application/json" \
  -d '{"text":"I thought through three thorough options.","accent":"US English","speed":1.0}' \
  --output sample.wav

# 3. Transcribe local audio
curl -X POST http://localhost:8100/transcribe \
  -F "file=@sample.wav" \
  -F "language=en"

# 4. Acoustic phoneme GOP pronunciation scoring
curl -X POST http://localhost:8100/pronunciation-score \
  -F "file=@sample.wav" \
  -F "targetSentence=I thought through three thorough options."
```

## Real-Time Voice Tutor (Pipecat)

`voice_tutor.py` connects **Silero VAD -> Faster-Whisper STT -> Gemini or Local Ollama LLM -> Kokoro TTS** for low-latency spoken practice:

```bash
# Local mic/speaker with Gemini
GEMINI_API_KEY=your_key python voice_tutor.py --llm gemini --accent us --cefr B1

# 100% offline with local Ollama
OLLAMA_BASE_URL=http://localhost:11434/v1 python voice_tutor.py --llm ollama --model llama3.1:8b

# Daily WebRTC room via Docker Compose
DAILY_ROOM_URL=https://your-domain.daily.co/lingua-pulse docker compose --profile tutor up voice-tutor
```

## Open-Source Attributions

This service builds on and integrates with the following open-source speech projects:

- **Kokoro-82M Neural TTS**: [hexgrad/kokoro](https://github.com/hexgrad/kokoro)
- **Piper Fast Local Neural TTS**: [rhasspy/piper](https://github.com/rhasspy/piper)
- **Sherpa-ONNX On-Device Speech Toolkit**: [k2-fsa/sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
- **Montreal Forced Aligner (MFA)**: [MontrealCorpusTools/Montreal-Forced-Aligner](https://github.com/MontrealCorpusTools/Montreal-Forced-Aligner)
- **Kaldi Goodness of Pronunciation (GOP)**: [jimbozhang/kaldi-gop](https://github.com/jimbozhang/kaldi-gop)
- **Pipecat Real-Time Voice & Multimodal Framework**: [pipecat-ai/pipecat](https://github.com/pipecat-ai/pipecat)
