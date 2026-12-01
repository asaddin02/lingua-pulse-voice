"""
LinguaPulse Real-Time Voice Tutor (Pipecat Blueprint)

Full-duplex conversational English voice tutor powered by Pipecat (pipecat-ai/pipecat):
  Microphone / WebRTC -> Silero VAD -> Faster-Whisper STT -> Gemini or Ollama LLM -> Kokoro TTS -> Speaker

Usage:
  # Local microphone/speaker mode with Gemini:
  GEMINI_API_KEY=... python voice_tutor.py --llm gemini --accent us --cefr B1

  # 100% offline mode with local Ollama (e.g. llama3.1 / qwen2.5):
  OLLAMA_BASE_URL=http://localhost:11434/v1 python voice_tutor.py --llm ollama --model llama3.1:8b

  # Daily WebRTC room mode (for browser integration):
  DAILY_ROOM_URL=https://your-domain.daily.co/lingua-pulse python voice_tutor.py --transport daily
"""

from __future__ import annotations

import argparse
import asyncio
import io
import logging
import os
import tempfile
import wave
from typing import AsyncGenerator

import httpx
import numpy as np

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("lingua-pulse.voice-tutor")

SPEECH_ENGINE_URL = os.getenv("LOCAL_SPEECH_ENGINE_URL", "http://localhost:8100").rstrip("/")


def build_tutor_system_prompt(cefr: str, accent: str) -> str:
    accent_label = "UK English (Received Pronunciation)" if accent == "uk" else "US English"
    return (
        f"You are Pulse, a warm, encouraging real-time English voice tutor ({accent_label}) "
        f"coaching a learner at CEFR {cefr} level (many learners are Indonesian speakers). "
        "Keep every spoken reply concise (1 to 3 natural sentences) so the conversation feels brisk and human. "
        "When the learner makes a noticeable grammar or pronunciation slip, model the natural phrasing gently "
        "in one short clause, then ask a natural follow-up question to keep them speaking."
    )


async def run_voice_tutor(args: argparse.Namespace) -> None:
    """Assemble and run the Pipecat real-time voice pipeline."""
    # Deferred Pipecat imports so `py_compile` and `--help` work without heavy runtime deps
    from pipecat.audio.vad.silero import SileroVADAnalyzer  # type: ignore
    from pipecat.frames.frames import (  # type: ignore
        AudioRawFrame,
        ErrorFrame,
        Frame,
        LLMMessagesFrame,
        TranscriptionFrame,
    )
    from pipecat.pipeline.pipeline import Pipeline  # type: ignore
    from pipecat.pipeline.runner import PipelineRunner  # type: ignore
    from pipecat.pipeline.task import PipelineParams, PipelineTask  # type: ignore
    from pipecat.processors.aggregators.openai_llm_context import (  # type: ignore
        OpenAILLMContext,
    )
    from pipecat.services.ai_services import SegmentedSTTService, TTSService  # type: ignore

    # ------------------------------------------------------------------
    # 1. Local Faster-Whisper STT Service
    # ------------------------------------------------------------------
    class FasterWhisperLocalSTT(SegmentedSTTService):
        def __init__(self, model_size: str = "base.en", device: str = "auto") -> None:
            super().__init__()
            from faster_whisper import WhisperModel  # type: ignore

            logger.info("Initializing Faster-Whisper STT (%s, %s)...", model_size, device)
            self._model = WhisperModel(model_size, device=device, compute_type="int8")

        async def run_stt(self, audio: bytes) -> AsyncGenerator[Frame, None]:
            if not audio:
                return
            wav_fd, wav_path = tempfile.mkstemp(suffix=".wav")
            os.close(wav_fd)
            try:
                with wave.open(wav_path, "wb") as wf:
                    wf.setnchannels(1)
                    wf.setsampwidth(2)
                    wf.setframerate(16000)
                    wf.writeframes(audio)

                segments, _ = await asyncio.to_thread(
                    lambda: list(self._model.transcribe(wav_path, language="en", vad_filter=True))
                )
                text = " ".join(s.text.strip() for s in segments if s.text.strip()).strip()
                if text:
                    logger.info("Learner said: %s", text)
                    yield TranscriptionFrame(text=text, user_id="learner", timestamp="")
            except Exception as exc:
                logger.exception("Faster-Whisper STT error")
                yield ErrorFrame(f"STT failed: {exc}")
            finally:
                if os.path.exists(wav_path):
                    os.unlink(wav_path)

    # ------------------------------------------------------------------
    # 2. Local Kokoro-82M TTS Service (in-process or via speech-engine HTTP)
    # ------------------------------------------------------------------
    class KokoroLocalTTS(TTSService):
        def __init__(self, accent: str = "us", voice: str | None = None) -> None:
            super().__init__(sample_rate=24000)
            self._accent = "UK English" if accent == "uk" else "US English"
            self._voice = voice or ("bf_emma" if accent == "uk" else "af_heart")
            self._lang_code = "b" if accent == "uk" else "a"
            self._pipeline = None
            try:
                from kokoro import KPipeline  # type: ignore

                self._pipeline = KPipeline(lang_code=self._lang_code)
                logger.info("Using in-process Kokoro-82M TTS (voice=%s)", self._voice)
            except Exception:
                logger.info(
                    "In-process Kokoro not installed; proxying TTS to %s/tts", SPEECH_ENGINE_URL
                )

        async def run_tts(self, text: str) -> AsyncGenerator[Frame, None]:
            cleaned = text.strip()
            if not cleaned:
                return
            try:
                if self._pipeline is not None:
                    def _synth() -> bytes:
                        chunks = [
                            np.asarray(audio, dtype=np.float32)
                            for _gs, _ps, audio in self._pipeline(cleaned, voice=self._voice)
                            if audio is not None
                        ]
                        if not chunks:
                            return b""
                        merged = np.clip(np.concatenate(chunks), -1.0, 1.0)
                        return (merged * 32767.0).astype(np.int16).tobytes()

                    pcm = await asyncio.to_thread(_synth)
                    if pcm:
                        yield AudioRawFrame(audio=pcm, sample_rate=24000, num_channels=1)
                    return

                # Fallback: call the running FastAPI speech-engine /tts endpoint
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(
                        f"{SPEECH_ENGINE_URL}/tts",
                        json={"text": cleaned, "accent": self._accent, "voice": self._voice},
                    )
                    resp.raise_for_status()
                    with wave.open(io.BytesIO(resp.content), "rb") as wf:
                        sr = wf.getframerate()
                        ch = wf.getnchannels()
                        pcm = wf.readframes(wf.getnframes())
                    yield AudioRawFrame(audio=pcm, sample_rate=sr, num_channels=ch)
            except Exception as exc:
                logger.exception("Kokoro TTS error")
                yield ErrorFrame(f"TTS failed: {exc}")

    # ------------------------------------------------------------------
    # 3. LLM Service (Gemini or Local Ollama)
    # ------------------------------------------------------------------
    if args.llm == "gemini":
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is required when --llm gemini is selected.")
        from pipecat.services.google import GoogleLLMService  # type: ignore

        llm = GoogleLLMService(
            api_key=api_key,
            model=args.model or "gemini-2.5-flash",
        )
    else:
        from pipecat.services.openai import OpenAILLMService  # type: ignore

        ollama_base = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
        llm = OpenAILLMService(
            api_key=os.getenv("OLLAMA_API_KEY", "ollama"),
            base_url=ollama_base,
            model=args.model or "llama3.1:8b",
        )

    # ------------------------------------------------------------------
    # 4. Audio Transport (Local Mic/Speaker or Daily WebRTC) + Silero VAD
    # ------------------------------------------------------------------
    vad = SileroVADAnalyzer()

    if args.transport == "daily":
        room_url = os.getenv("DAILY_ROOM_URL", "").strip()
        if not room_url:
            raise RuntimeError("DAILY_ROOM_URL is required for --transport daily.")
        from pipecat.transports.services.daily import (  # type: ignore
            DailyParams,
            DailyTransport,
        )

        transport = DailyTransport(
            room_url=room_url,
            token=os.getenv("DAILY_TOKEN"),
            bot_name="LinguaPulse Voice Tutor",
            params=DailyParams(
                audio_in_enabled=True,
                audio_out_enabled=True,
                vad_enabled=True,
                vad_analyzer=vad,
            ),
        )
    else:
        from pipecat.transports.local.audio import (  # type: ignore
            LocalAudioTransport,
            LocalAudioTransportParams,
        )

        transport = LocalAudioTransport(
            LocalAudioTransportParams(
                audio_in_enabled=True,
                audio_out_enabled=True,
                audio_in_sample_rate=16000,
                audio_out_sample_rate=24000,
                vad_enabled=True,
                vad_analyzer=vad,
            )
        )

    # ------------------------------------------------------------------
    # 5. Assemble Pipeline & Run
    # ------------------------------------------------------------------
    stt = FasterWhisperLocalSTT(model_size=args.whisper_model)
    tts = KokoroLocalTTS(accent=args.accent, voice=args.voice)

    messages = [
        {"role": "system", "content": build_tutor_system_prompt(args.cefr, args.accent)},
    ]
    context = OpenAILLMContext(messages)
    context_aggregator = llm.create_context_aggregator(context)

    pipeline = Pipeline(
        [
            transport.input(),
            stt,
            context_aggregator.user(),
            llm,
            tts,
            transport.output(),
            context_aggregator.assistant(),
        ]
    )

    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            allow_interruptions=True,
            enable_metrics=True,
            enable_usage_metrics=True,
        ),
    )

    # Greet the learner on startup
    greeting = LLMMessagesFrame(
        [
            *messages,
            {
                "role": "user",
                "content": "Greet the learner warmly in one sentence and ask what topic they want to practice today.",
            },
        ]
    )
    await task.queue_frame(greeting)

    runner = PipelineRunner()
    logger.info(
        "Starting LinguaPulse Pipecat Voice Tutor (transport=%s, llm=%s, cefr=%s, accent=%s)",
        args.transport,
        args.llm,
        args.cefr,
        args.accent,
    )
    await runner.run(task)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="LinguaPulse Pipecat Real-Time Voice Tutor")
    parser.add_argument(
        "--transport",
        choices=["local", "daily"],
        default="local",
        help="Audio transport: local mic/speaker or Daily WebRTC room",
    )
    parser.add_argument(
        "--llm",
        choices=["gemini", "ollama"],
        default="gemini" if os.getenv("GEMINI_API_KEY") else "ollama",
        help="LLM backend (Gemini cloud or local Ollama)",
    )
    parser.add_argument("--model", default="", help="Override LLM model name")
    parser.add_argument("--whisper-model", default=os.getenv("WHISPER_MODEL", "base.en"))
    parser.add_argument("--accent", choices=["us", "uk"], default="us")
    parser.add_argument("--voice", default=None, help="Kokoro voice ID (e.g., af_heart, bf_emma)")
    parser.add_argument("--cefr", default="B1", help="Target learner CEFR level (A1-C2)")
    return parser.parse_args()


if __name__ == "__main__":
    cli_args = parse_args()
    asyncio.run(run_voice_tutor(cli_args))
