#!/usr/bin/env bash
set -eu
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends python3-venv ffmpeg
python3 -m venv "$HOME/.linguapulse-speech"
"$HOME/.linguapulse-speech/bin/pip" install fastapi uvicorn python-multipart numpy faster-whisper 'pydantic>=2'
"$HOME/.linguapulse-speech/bin/python" -c 'from faster_whisper import WhisperModel; WhisperModel("tiny.en", device="cpu", compute_type="int8")'
npm ci
GEMINI_API_KEY='' npm run build
