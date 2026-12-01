"""Prepare translation and audio on the GitHub runner."""
import io
import json
import os
import pathlib
import wave
import zipfile

import ctranslate2
import lameenc
import onnxruntime
from sacremoses import MosesTokenizer, MosesDetokenizer, MosesPunctNormalizer
from subword_nmt.apply_bpe import BPE
from piper import PiperVoice

out = pathlib.Path("dist-voice")
audio = out / "audio"
audio.mkdir(parents=True, exist_ok=True)
models = pathlib.Path(os.environ["RUNNER_TEMP"])
with zipfile.ZipFile(models / "translation.zip") as archive:
    archive.extractall(models / "translation")
root = next((models / "translation").rglob("bpe.model")).parent
normalizer = MosesPunctNormalizer(lang="en")
tokenizer = MosesTokenizer(lang="en")
detokenizer = MosesDetokenizer(lang="id")
with (root / "bpe.model").open() as codes:
    bpe = BPE(codes)
translator = ctranslate2.Translator(str(root / "model"), device="cpu", compute_type="int8", intra_threads=3)
items = []
for path in sorted(pathlib.Path("content/stages").glob("*.json")):
    stage = json.loads(path.read_text())
    for ex in stage["exercises"]:
        if ex["type"] == "speak_phrase":
            items.append(dict(id=ex["id"], stage=stage["stageId"], level=stage["cefrPlus"], text=ex["targetSentence"]))
for start in range(0, len(items), 32):
    batch = items[start:start+32]
    inputs = [bpe.segment_tokens(tokenizer.tokenize(normalizer.normalize(item["text"]))) for item in batch]
    for item, result in zip(batch, translator.translate_batch(inputs, beam_size=4)):
        item["meaning"] = detokenizer.detokenize(" ".join(result.hypotheses[0]).replace("@@ ", "").split()).strip()
        if not item["meaning"]:
            raise ValueError(item["id"])
assert len(items) == len({item["id"] for item in items}) == 1000
(out / "phrases.json").write_text(json.dumps(items, ensure_ascii=False))
# Constrain ORT to runner CPU quota; each sentence is synthesized only at build time.
session_options = onnxruntime.SessionOptions()
session_options.intra_op_num_threads = 3
from piper.config import PiperConfig
model = models / "voice.onnx"
voice = PiperVoice(session=onnxruntime.InferenceSession(str(model), sess_options=session_options, providers=["CPUExecutionProvider"]), config=PiperConfig.from_dict(json.loads((models / "voice.onnx.json").read_text())))
for index, item in enumerate(items):
    wav = io.BytesIO()
    with wave.open(wav, "wb") as stream:
        voice.synthesize_wav(item["text"], stream)
    wav.seek(0)
    with wave.open(wav, "rb") as stream:
        encoder = lameenc.Encoder()
        encoder.set_in_sample_rate(stream.getframerate())
        encoder.set_channels(stream.getnchannels())
        encoder.set_bit_rate(64)
        data = encoder.encode(stream.readframes(stream.getnframes())) + encoder.flush()
        (audio / (item["id"] + ".mp3")).write_bytes(data)
    if index % 100 == 0:
        print("Rendered", index + 1, flush=True)
