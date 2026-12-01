#!/usr/bin/env bash
set -eu
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends python3-venv ffmpeg
bash .devcontainer/install-speech.sh
npm ci
GEMINI_API_KEY='' npm run build
