#!/usr/bin/env bash
set -eu
python3 -m venv "$HOME/.linguapulse-speech"
"$HOME/.linguapulse-speech/bin/pip" install fastapi uvicorn python-multipart 'numpy<2.3' 'faster-whisper==1.2.1' 'ctranslate2==4.6.0' 'onnxruntime==1.22.1' 'av==15.1.0' 'pydantic>=2'
model_dir="$HOME/.linguapulse-speech/models/tiny.en"
mkdir -p "$model_dir"
model_url=https://huggingface.co/Systran/faster-whisper-tiny.en/resolve/0d3d19a32d3338f10357c0889762bd8d64bbdeba
for file in model.bin config.json tokenizer.json vocabulary.txt; do
  curl --fail --location --silent --show-error --retry 3 "$model_url/$file" -o "$model_dir/$file.part"
  mv "$model_dir/$file.part" "$model_dir/$file"
done
"$HOME/.linguapulse-speech/bin/python" -c 'import sys; from faster_whisper import WhisperModel; WhisperModel(sys.argv[1], device="cpu", compute_type="int8")' "$model_dir"
