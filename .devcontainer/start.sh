#!/usr/bin/env bash
set -eu
export WHISPER_MODEL="$HOME/.linguapulse-speech/models/tiny.en"
if ! curl -fsS -o /dev/null http://127.0.0.1:8100/openapi.json; then
  nohup "$HOME/.linguapulse-speech/bin/uvicorn" app:app --app-dir services/speech-engine --host 127.0.0.1 --port 8100 >/tmp/linguapulse-whisper.log 2>&1 </dev/null &
fi
if ! curl -fsS -o /dev/null http://127.0.0.1:3000; then
  nohup npm start -- --hostname 0.0.0.0 >/tmp/linguapulse-app.log 2>&1 </dev/null &
fi
