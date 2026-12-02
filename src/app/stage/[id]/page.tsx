'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Volume2,
  Mic,
  Square,
  CheckCircle2,
  XCircle,
  Sparkles,
  Crown,
  BookOpen,
  Clock,
  Key,
  RotateCcw,
  Loader2,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Lightbulb,
} from 'lucide-react';
import { StageExercise, StageTipsCard, AudioSpeechAnalysis } from '@/lib/types';
import { gradeExercise, GradeResult } from '@/lib/grading';
import { playPhraseAudio } from '@/lib/audio-player';
import { blobToBase64 } from '@/lib/audio';
import {
  startWhisperRecording,
  WhisperRecordingSession,
} from '@/lib/whisper-browser';
import { buildApiHeaders } from '@/lib/settings';
import { transcribeRecording } from '@/lib/transcribe';
import { useApp } from '@/components/AppContext';

interface StageDetail {
  id: number;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: string;
  cefrPlus: string;
  stageNumber: number;
  title: string;
  grammarFocus: string;
  vocabTheme: string;
  stageType: string;
  status: string;
  stars: number;
  crowns: number;
  legendary: boolean;
  tips: StageTipsCard | null;
  exercises: StageExercise[] | null;
  contentStatus?: 'authored' | 'draft';
}

const TYPE_LABEL: Record<string, string> = {
  word_bank: 'Susun kalimat',
  fill_blank: 'Lengkapi kalimat',
  match_pairs: 'Pasangkan',
  error_spotter: 'Temukan kesalahan',
  listen_type: 'Dengar & ketik',
  speak_phrase: 'Ucapkan',
  translation_mcq: 'Terjemahan',
  reorder_dialogue: 'Urutkan dialog',
  minimal_pair_listening: 'Bedakan bunyi',
  dialogue_choice: 'Pilih respons',
};

export default function StagePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const stageId = Number(params.id);
  const isLegendaryMode = searchParams.get('legendary') === '1';

  const { stats, settings, activeProfileId, refreshStats, hasAiKey, openSettings } = useApp();

  const [stage, setStage] = useState<StageDetail | null>(null);
  const [exercises, setExercises] = useState<StageExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Phase: 'tips' -> 'playing' -> 'completed'
  const [phase, setPhase] = useState<'tips' | 'playing' | 'completed'>('tips');
  const [showIndonesian, setShowIndonesian] = useState(true);
  const [idx, setIdx] = useState(0);

  // Per-exercise input state
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [selectedTiles, setSelectedTiles] = useState<string[]>([]);
  const [typedText, setTypedText] = useState<string>('');
  const [transcript, setTranscript] = useState<string>('');
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Array<{ left: string; right: string }>>([]);
  const [dialogueOrder, setDialogueOrder] = useState<string[]>([]);

  // Speech recording state
  const [listening, setListening] = useState(false);
  const [whisperTranscribing, setWhisperTranscribing] = useState(false);
  const [whisperStatus, setWhisperStatus] = useState<string | null>(null);
  const whisperSessionRef = useRef<WhisperRecordingSession | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [aiCoachLoading, setAiCoachLoading] = useState(false);
  const [aiCoachResult, setAiCoachResult] = useState<AudioSpeechAnalysis | null>(null);
  const [aiCoachError, setAiCoachError] = useState<string | null>(null);

  // Grading & session tracking
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  const [resultsLog, setResultsLog] = useState<
    Array<{
      id: string;
      prompt: string;
      expectedAnswer: string;
      explanation: string;
      correct: boolean;
      score: number;
      userAnswer: string;
    }>
  >([]);
  const [completionSummary, setCompletionSummary] = useState<{
    earnedXp: number;
    earnedGems: number;
    earnedStars: number;
    crowns: number;
    nextStageId: number;
    newlyUnlockedAchievements?: string[];
  } | null>(null);

  // Legendary timer (180s)
  const [timeLeft, setTimeLeft] = useState<number>(180);

  // Optional AI Extra Practice state
  const [extraLoading, setExtraLoading] = useState(false);
  const [extraMessage, setExtraMessage] = useState<string | null>(null);

  const loadStage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/stage/${stageId}`, {
        cache: 'no-store',
        headers: buildApiHeaders(settings, activeProfileId),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load stage');
      setStage(data);
      const exList: StageExercise[] = data.exercises || [];
      setExercises(exList);
      setPhase(isLegendaryMode || !data.tips ? 'playing' : 'tips');
      setIdx(0);
      setResultsLog([]);
      setCompletionSummary(null);
      setTimeLeft(180);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load stage');
    } finally {
      setLoading(false);
    }
  }, [stageId, isLegendaryMode, settings, activeProfileId]);

  useEffect(() => {
    setShowIndonesian(settings.showIndonesianGloss ?? true);
  }, [settings.showIndonesianGloss]);

  useEffect(() => {
    loadStage();
  }, [loadStage]);

  const currentEx = exercises[idx] ?? null;

  const practiceFrame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (currentEx?.type !== 'speak_phrase' || gradeResult) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== practiceFrame.current?.contentWindow) return;
      const data = event.data;
      if (data?.type === 'linguapulse-transcript' && data.id === currentEx.id && typeof data.text === 'string') {
        setTranscript(data.text.slice(0, 2000));
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [currentEx, gradeResult]);

  // Reset per-exercise state when index changes
  useEffect(() => {
    setSelectedOption('');
    setSelectedTiles([]);
    setTypedText('');
    setTranscript('');
    setSelectedLeft(null);
    setMatchedPairs([]);
    setGradeResult(null);
    setAudioBase64(null);
    setAiCoachResult(null);
    setAiCoachError(null);
    setWhisperStatus(null);
    setWhisperTranscribing(false);
    setListening(false);
    whisperSessionRef.current?.cancel();
    whisperSessionRef.current = null;
    if (currentEx?.type === 'reorder_dialogue' && currentEx.dialogueLines) {
      setDialogueOrder(currentEx.dialogueLines.map((l) => `${l.speaker}: ${l.text}`));
    } else {
      setDialogueOrder([]);
    }
  }, [idx, currentEx]);

  // Countdown timer in Legendary Mode
  useEffect(() => {
    if (!isLegendaryMode || phase !== 'playing') return;
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [isLegendaryMode, phase, timeLeft]);

  const handlePlayAudio = (text: string) => {
    playPhraseAudio(text, {
      rate: settings.speechRate,
      voiceName: settings.ttsVoice,
      accent: settings.tutorAccent,
    });
  };

  useEffect(() => {
    return () => {
      whisperSessionRef.current?.cancel();
      whisperSessionRef.current = null;
    };
  }, []);

  const startLocalSpeechCheck = async () => {
    if (typeof window === 'undefined') return;

    if (settings.sttEngine !== 'web_speech') {
      // Toggle stop & transcribe if already recording
      if (listening && whisperSessionRef.current) {
        const session = whisperSessionRef.current;
        whisperSessionRef.current = null;
        setListening(false);
        setWhisperTranscribing(true);
        setAiCoachError(null);
        setWhisperStatus('Menyiapkan transkripsi…');
        try {
          const blob = await session.stop();
          const b64 = await blobToBase64(blob).catch(() => null);
          if (b64) setAudioBase64(b64);

          const result = await transcribeRecording(blob, settings, (ev) => {
            if (ev.message) setWhisperStatus(ev.message);
          });
          if (result.text) {
            setTranscript(result.text);
          } else {
            setAiCoachError('Offline Whisper heard silence. Speak clearly and try again, or type below.');
          }
        } catch (err) {
          setAiCoachError(
            err instanceof Error ? err.message : 'Offline Whisper transcription failed.'
          );
        } finally {
          setWhisperTranscribing(false);
          setWhisperStatus(null);
        }
        return;
      }

      // Start new Offline Whisper microphone capture
      setAiCoachError(null);
      setWhisperStatus(null);
      try {
        const session = await startWhisperRecording();
        whisperSessionRef.current = session;
        setListening(true);
      } catch (err) {
        setAiCoachError(
          err instanceof Error ? err.message : 'Could not start microphone for Offline Whisper.'
        );
      }
      return;
    }

    // Default: Web Speech API
    const SR =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SR) {
      setAiCoachError('Browser Web Speech API unavailable here. Type what you said below to run Match Check.');
      return;
    }

    const rec = new SR() as {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = settings.tutorAccent === 'UK English' ? 'en-GB' : 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const heard = ev.results[0]?.[0]?.transcript || '';
      setTranscript(heard);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleAiCoachFeedback = async () => {
    if (!currentEx) return;
    setAiCoachLoading(true);
    setAiCoachError(null);
    try {
      const res = await fetch('/api/analyze-speech', {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({
          targetSentence: currentEx.targetSentence,
          transcript: transcript || currentEx.targetSentence,
          audioBase64: audioBase64 || undefined,
          accent: settings.tutorAccent,
          source: 'stage',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiCoachError(data.message || data.error || 'AI Coach unavailable');
        return;
      }
      setAiCoachResult(data.analysis);
    } catch {
      setAiCoachError('Network error reaching optional AI Coach. Local Match Check still works offline.');
    } finally {
      setAiCoachLoading(false);
    }
  };

  const handleCheckAnswer = () => {
    if (!currentEx) return;
    const res = gradeExercise(currentEx, {
      selectedOption,
      selectedTiles,
      typedText,
      transcript,
      userPairs: matchedPairs,
      submittedOrder: dialogueOrder,
    });
    setGradeResult(res);
    setResultsLog((prev) => [
      ...prev,
      {
        id: currentEx.id,
        prompt: currentEx.prompt,
        expectedAnswer: currentEx.targetSentence,
        explanation: currentEx.explanation,
        correct: res.correct,
        score: res.score,
        userAnswer: res.userDisplay,
      },
    ]);

    if (!res.correct && !settings.unlimitedHearts) {
      fetch('/api/stats', {
        method: 'PATCH',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({ action: 'lose_heart' }),
      })
        .then(() => refreshStats())
        .catch(() => undefined);
    }
  };

  const handleNext = async () => {
    if (idx + 1 < exercises.length) {
      setIdx(idx + 1);
      return;
    }

    // Complete stage
    const correctCount = resultsLog.filter((r) => r.correct).length;
    const accuracy = exercises.length > 0 ? Math.round((correctCount / exercises.length) * 100) : 100;
    const wrongAnswers = resultsLog
      .filter((r) => !r.correct)
      .map((r) => ({
        itemKey: `stage:${stageId}:${r.id}`,
        originalText: r.userAnswer,
        expectedOrCorrected: r.expectedAnswer,
        explanation: r.explanation,
        prompt: r.prompt,
      }));

    try {
      const res = await fetch(`/api/stage/${stageId}/complete`, {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({
          accuracy,
          wrongAnswers,
          exerciseResults: resultsLog.map((r) => ({
            id: r.id,
            prompt: r.prompt,
            expectedAnswer: r.expectedAnswer,
            explanation: r.explanation,
            correct: r.correct,
            score: r.score,
          })),
          legendaryAttempt: isLegendaryMode && timeLeft > 0,
          unlimitedHearts: settings.unlimitedHearts,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCompletionSummary(data);
        await refreshStats();
      }
    } catch {
      // offline fallback summary
      setCompletionSummary({
        earnedXp: 25,
        earnedGems: 15,
        earnedStars: accuracy >= 90 ? 3 : 2,
        crowns: 1,
        nextStageId: Math.min(500, stageId + 1),
      });
    }
    setPhase('completed');
  };

  const handleAiExtraPractice = async () => {
    setExtraLoading(true);
    setExtraMessage(null);
    try {
      const res = await fetch(`/api/stage/${stageId}/generate`, {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({ extraPractice: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtraMessage(data.message || data.error || 'Needs API key');
        return;
      }
      if (Array.isArray(data.exercises) && data.exercises.length > 0) {
        setExercises(data.exercises);
        setIdx(0);
        setResultsLog([]);
        setPhase('playing');
      }
    } catch {
      setExtraMessage('AI Extra Practice requires a network connection and a Gemini API key.');
    } finally {
      setExtraLoading(false);
    }
  };

  const moveDialogueLine = (from: number, delta: number) => {
    const to = from + delta;
    if (to < 0 || to >= dialogueOrder.length) return;
    const copy = [...dialogueOrder];
    [copy[from], copy[to]] = [copy[to], copy[from]];
    setDialogueOrder(copy);
  };

  useEffect(() => {
    const right = resultsLog.filter((r) => r.correct).length;
    if (phase !== 'completed' || !resultsLog.length || right / resultsLog.length < 0.8) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    import('canvas-confetti').then(({ default: confetti }) =>
      confetti({ particleCount: 70, disableForReducedMotion: true, spread: 70, origin: { y: 0.35 }, colors: ['#13B889', '#39C6CB', '#FFD166', '#FF8378'] }),
    ).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-6 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-green" />
      </div>
    );
  }

  if (error || !stage) {
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <div className="p-4 rounded-2xl bg-rose-500/10 text-rose-500 font-bold">{error || 'Stage not found'}</div>
        <Link href="/" className="inline-flex items-center gap-2 font-bold text-brand-blue">
          <ArrowLeft className="w-4 h-4" /> Back to 500-Stage Path
        </Link>
      </div>
    );
  }

  const micState = whisperTranscribing ? 'processing' : listening ? 'recording' : 'ready';
  const missed = resultsLog.filter((r) => !r.correct);
  const correctCount = resultsLog.length - missed.length;
  const progressPct = exercises.length > 0 ? Math.round(((idx + (gradeResult ? 1 : 0)) / exercises.length) * 100) : 0;

  return (
    <div className="lesson-workbook max-w-3xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Back to path"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-brand-green/15 text-brand-green text-xs font-black">
                {stage.cefrPlus}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Stage {stage.stageNumber} / 500 • Unit {stage.unitNumber}
              </span>
              {isLegendaryMode && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 text-xs font-black">
                  <Crown className="w-3 h-3" /> Legendary (No Hints)
                </span>
              )}
            </div>
            <h1 className="text-xl font-black mt-0.5">{stage.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isLegendaryMode && phase === 'playing' && (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500 font-black text-xs">
              <Clock className="w-3.5 h-3.5" /> {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </span>
          )}
          {!isLegendaryMode && (
            <Link
              href={`/stage/${stageId}?legendary=1`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-500/40 text-amber-600 dark:text-amber-400 text-xs font-extrabold hover:bg-amber-500/10"
            >
              <Crown className="w-3.5 h-3.5" /> Legendary Replay
            </Link>
          )}
        </div>
      </div>

      {stage.contentStatus !== 'authored' && (
        <div
          data-testid="draft-stage-warning"
          className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-700 dark:text-amber-300"
        >
          Draft Stage (Legacy Content): This stage has not yet been replaced with fully authored content. Unit 1 (Stages 1–80) is authored and verified.
        </div>
      )}

      {/* Phase 1: Static Tips Card */}
      {phase === 'tips' && stage.tips && (
        <div className="lesson-card p-5 sm:p-8 space-y-7">
          <div className="flex items-center justify-between gap-2">
            <div className="eyebrow flex items-center gap-2">
              <BookOpen className="w-4 h-4" aria-hidden="true" /> Bekal sebelum latihan
            </div>
            <button
              type="button"
              aria-pressed={showIndonesian}
              data-testid="toggle-indonesian-btn"
              onClick={() => setShowIndonesian((v) => !v)}
              className="quiet-button"
            >
              Arti Indonesia · {showIndonesian ? 'ON' : 'OFF'}
            </button>
          </div>

          <section className="grammar-sheet" aria-labelledby="grammar-title">
            <h2 id="grammar-title">{stage.tips.grammarTitle}</h2>
            <p>{stage.tips.grammarSummary}</p>
            {stage.tips.grammarFormula && (
              <div className="formula">
                <span>Pola</span>
                <code>{stage.tips.grammarFormula}</code>
              </div>
            )}
            {stage.tips.grammarExamples?.length > 0 && (
              <ul className="grid gap-2" data-testid="grammar-examples">
                {stage.tips.grammarExamples.map((example) => (
                  <li key={example} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handlePlayAudio(example)}
                      aria-label={`Dengarkan: ${example}`}
                      className="w-9 h-9 shrink-0 grid place-items-center rounded-full bg-brand-mint text-brand-green dark:bg-slate-800 dark:text-emerald-300 hover:scale-105"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span lang="en" className="font-display italic text-xl leading-snug">{example}</span>
                  </li>
                ))}
              </ul>
            )}
            {showIndonesian && stage.tips.indonesianNote && (
              <div className="id-note">
                <Lightbulb className="w-4 h-4" aria-hidden="true" />
                <span>{stage.tips.indonesianNote}</span>
              </div>
            )}
          </section>

          <details className="lesson-vocab" open>
            <summary>Kosakata pelajaran ini ({stage.tips.vocab.length} kata)</summary>
            <div className="vocab-grid">
              {stage.tips.vocab.map((v) => (
                <div key={v.word} className="vocab-card">
                  <div>
                    <b lang="en">{v.word}</b>
                    {(v.ipa || v.pos) && (
                      <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
                        {v.ipa} {v.pos && <i>{v.pos}</i>}
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => handlePlayAudio(v.word)} aria-label={`Dengarkan ${v.word}`}>
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {showIndonesian && <span className="gloss">{v.glossId}</span>}
                  <p className="ex" lang="en">{v.example}</p>
                </div>
              ))}
            </div>
          </details>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="start-lesson-btn"
              onClick={() => setPhase('playing')}
              className="button button-primary w-full sm:w-auto"
            >
              Mulai {exercises.length} soal
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Phase 2: Interactive Exercise Loop */}
      {phase === 'playing' && currentEx && (
        <div key={idx} className="lesson-card p-5 sm:p-7 space-y-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
              <span>
                Soal {idx + 1} dari {exercises.length} ·{' '}
                <span className="text-brand-green dark:text-emerald-300">
                  {TYPE_LABEL[currentEx.type] || currentEx.type.replace(/_/g, ' ')}
                </span>
              </span>
              {currentEx.isReview && (
                <span className="px-2 py-0.5 rounded-md bg-brand-purple/15 text-brand-purple dark:text-violet-300 font-extrabold text-xs">
                  Spaced Review (Stage {currentEx.reviewFromStage})
                </span>
              )}
            </div>
            <div
              className="lesson-progress"
              role="progressbar"
              aria-label="Kemajuan pelajaran"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
            >
              <i style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <p className="lesson-prompt" data-testid="exercise-prompt">
            {currentEx.prompt}
          </p>

          {!isLegendaryMode && currentEx.hint && (
            <p className="flex gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
              <Lightbulb className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
              <span>Hint: {currentEx.hint}</span>
            </p>
          )}

          {/* 1. WORD BANK */}
          {currentEx.type === 'word_bank' && (
            <div className="space-y-4">
              <div className="min-h-[68px] p-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 flex flex-wrap gap-2" aria-label="Kalimatmu">
                {selectedTiles.length === 0 && (
                  <span className="text-sm text-slate-500 dark:text-slate-400 font-medium self-center">
                    Tap word tiles below in order...
                  </span>
                )}
                {selectedTiles.map((tile, i) => (
                  <button
                    key={`${tile}-${i}`}
                    type="button"
                    disabled={Boolean(gradeResult)}
                    onClick={() => setSelectedTiles((prev) => prev.filter((_, j) => j !== i))}
                    className="tile placed"
                  >
                    {tile}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(currentEx.wordTiles || []).map((tile, i) => {
                  const usedCount = selectedTiles.filter((t) => t === tile).length;
                  const totalTileCount = (currentEx.wordTiles || []).filter((t) => t === tile).length;
                  const disabled = Boolean(gradeResult) || usedCount >= totalTileCount;
                  return (
                    <button
                      key={`${tile}-${i}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedTiles((prev) => [...prev, tile])}
                      className="tile"
                    >
                      {tile}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. FILL BLANK / ERROR SPOTTER / TRANSLATION MCQ / MINIMAL PAIR LISTENING */}
          {(currentEx.type === 'fill_blank' ||
            currentEx.type === 'error_spotter' ||
            currentEx.type === 'translation_mcq' ||
            currentEx.type === 'minimal_pair_listening' ||
            currentEx.type === 'dialogue_choice') && (
            <div className="space-y-3">
              {currentEx.flawedSentence && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-sm font-bold text-rose-600 dark:text-rose-400">
                  Original: &ldquo;{currentEx.flawedSentence}&rdquo;
                </div>
              )}
              {currentEx.type === 'dialogue_choice' && (currentEx.scenarioContext || currentEx.npcLine) && (
                <div className="p-4 rounded-2xl bg-brand-purple/10 border border-brand-purple/25 space-y-1.5">
                  {currentEx.scenarioContext && (
                    <p className="text-xs font-black uppercase tracking-wider text-brand-purple">
                      Scenario: {currentEx.scenarioContext}
                    </p>
                  )}
                  {currentEx.npcLine && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold">&ldquo;{currentEx.npcLine}&rdquo;</p>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(currentEx.npcLine!)}
                        className="p-2 rounded-xl bg-brand-purple/15 text-brand-purple shrink-0"
                        aria-label="Play partner line"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
              {currentEx.type === 'minimal_pair_listening' && (
                <button
                  type="button"
                  data-testid="play-target-word-btn"
                  onClick={() => handlePlayAudio(currentEx.targetSentence)}
                  className="listen-button"
                >
                  <span><Volume2 className="w-5 h-5" aria-hidden="true" /></span> Play Target Word
                </button>
              )}
              <div className="space-y-2.5">
                {(currentEx.options || []).map((opt, optIndex) => {
                  const picked = selectedOption === opt;
                  const state = gradeResult
                    ? opt === currentEx.correctOption || (picked && gradeResult.correct)
                      ? 'right'
                      : picked
                        ? 'wrong'
                        : ''
                    : picked
                      ? 'picked'
                      : '';
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={picked}
                      disabled={Boolean(gradeResult)}
                      onClick={() => setSelectedOption(opt)}
                      className={`choice ${state}`}
                    >
                      <span className="key" aria-hidden="true">{String.fromCharCode(65 + optIndex)}</span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. MATCH PAIRS */}
          {currentEx.type === 'match_pairs' && currentEx.pairs && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  {currentEx.pairs.map((p) => {
                    const isMatched = matchedPairs.some((m) => m.left === p.left);
                    return (
                      <button
                        key={p.left}
                        type="button"
                        disabled={Boolean(gradeResult) || isMatched}
                        onClick={() => setSelectedLeft(p.left)}
                        className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold text-left ${
                          isMatched
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : selectedLeft === p.left
                              ? 'border-brand-blue bg-brand-blue/10 text-brand-blue'
                              : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {p.left}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {[...currentEx.pairs]
                    .sort((a, b) => a.right.localeCompare(b.right))
                    .map((p) => {
                      const isMatched = matchedPairs.some((m) => m.right === p.right);
                      return (
                        <button
                          key={p.right}
                          type="button"
                          disabled={Boolean(gradeResult) || isMatched || !selectedLeft}
                          onClick={() => {
                            if (!selectedLeft) return;
                            setMatchedPairs((prev) => [...prev, { left: selectedLeft, right: p.right }]);
                            setSelectedLeft(null);
                          }}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold text-left ${
                            isMatched
                              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 hover:border-brand-blue'
                          }`}
                        >
                          {p.right}
                        </button>
                      );
                    })}
                </div>
              </div>
              {matchedPairs.length > 0 && !gradeResult && (
                <button
                  type="button"
                  onClick={() => setMatchedPairs([])}
                  className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset pairs
                </button>
              )}
            </div>
          )}

          {/* 4. REORDER DIALOGUE */}
          {currentEx.type === 'reorder_dialogue' && (
            <div className="space-y-2">
              {dialogueOrder.map((line, i) => (
                <div
                  key={`${line}-${i}`}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60"
                >
                  <span className="text-sm font-bold">
                    <span className="text-brand-blue mr-2">#{i + 1}</span>
                    {line}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(gradeResult) || i === 0}
                      onClick={() => moveDialogueLine(i, -1)}
                      aria-label="Move line up"
                      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(gradeResult) || i === dialogueOrder.length - 1}
                      onClick={() => moveDialogueLine(i, 1)}
                      aria-label="Move line down"
                      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 5. LISTEN & TYPE */}
          {currentEx.type === 'listen_type' && (
            <div className="space-y-4">
              <button
                type="button"
                data-testid="listen-sentence-btn"
                onClick={() => handlePlayAudio(currentEx.targetSentence)}
                className="listen-button"
              >
                <span><Volume2 className="w-5 h-5" aria-hidden="true" /></span> Listen to Sentence
              </button>
              <input
                type="text"
                aria-label="Ketik kalimat yang kamu dengar"
                disabled={Boolean(gradeResult)}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type what you hear..."
                className="lesson-input"
              />
            </div>
          )}

          {currentEx.type === 'speak_phrase' && !gradeResult && /^s\d+-/.test(currentEx.id) && (
            <details key={currentEx.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-3">
              <summary className="cursor-pointer font-bold">Latihan dengan terjemahan, suara contoh, dan koreksi</summary>
              <iframe ref={practiceFrame} title="Latihan bicara" loading="lazy" allow="microphone"
                src={(process.env.NEXT_PUBLIC_APP_BASE_PATH || '')+'/practice/index.html?embed=1#'+encodeURIComponent(currentEx.id)}
                className="w-full h-[640px] border-0 mt-3 rounded-xl" />
            </details>
          )}
          {/* 6. SPEAK PHRASE (Free Local Match Check + Optional AI Coach) */}
          {currentEx.type === 'speak_phrase' && (
            <div className="space-y-4">
              <div className="speak-stage" data-testid="speak-stage">
                <p className="speak-target" lang="en">&ldquo;{currentEx.targetSentence}&rdquo;</p>
                {currentEx.indonesianGloss && showIndonesian && !isLegendaryMode && (
                  <details className="text-sm"><summary className="cursor-pointer font-bold text-brand-green dark:text-emerald-300">Lihat arti bahasa Indonesia</summary>
                    <p className="pt-1">{currentEx.indonesianGloss}</p>
                  </details>
                )}
                {currentEx.phoneticTip && !isLegendaryMode && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 font-medium max-w-md">{currentEx.phoneticTip}</p>
                )}
                <button
                  type="button"
                  data-testid="mic-button"
                  data-state={micState}
                  disabled={Boolean(gradeResult) || whisperTranscribing}
                  onClick={startLocalSpeechCheck}
                  className="mic-button mt-2"
                  aria-label={
                    whisperTranscribing
                      ? 'Transcribing...'
                      : listening
                        ? settings.sttEngine !== 'web_speech' ? 'Stop & Transcribe' : 'Listening...'
                        : settings.sttEngine !== 'web_speech' ? 'Rekam dengan Whisper' : 'Speak (Free Local Match Check)'
                  }
                >
                  {whisperTranscribing ? (
                    <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
                  ) : listening ? (
                    <Square className="w-8 h-8" fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Mic className="w-10 h-10" aria-hidden="true" />
                  )}
                </button>
                {micState === 'recording' && (
                  <div className="wave-bars live" aria-hidden="true">
                    {[40, 75, 55, 95, 60, 85, 45, 70, 50].map((h, i) => (
                      <span key={i} style={{ '--h': `${h}%`, '--d': `${i * 0.08}s` } as React.CSSProperties} />
                    ))}
                  </div>
                )}
                <p className="mic-state" role="status" data-testid="mic-state">
                  {whisperTranscribing
                    ? whisperStatus || 'Mengubah ucapan menjadi teks…'
                    : listening
                      ? settings.sttEngine !== 'web_speech'
                        ? 'Merekam. Tekan lagi setelah selesai bicara.'
                        : 'Mendengarkan… ucapkan kalimatnya.'
                      : transcript
                        ? 'Transkrip siap. Periksa atau rekam ulang.'
                        : 'Tekan mikrofon, lalu ucapkan kalimatnya.'}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    data-testid="hear-model-btn"
                    onClick={() => handlePlayAudio(currentEx.targetSentence)}
                    className="quiet-button"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" /> Hear Model
                  </button>
                  <button
                    type="button"
                    disabled={aiCoachLoading}
                    data-testid="ai-coach-btn"
                    onClick={handleAiCoachFeedback}
                    className="quiet-button"
                  >
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                    {aiCoachLoading ? 'Analyzing...' : 'Get AI coach feedback'}
                    {!hasAiKey && (
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">· Needs API key</span>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="speak-transcript" className="text-sm font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  Local Transcript (Match Check — not an acoustic pronunciation score):
                </label>
                <input
                  id="speak-transcript"
                  type="text"
                  disabled={Boolean(gradeResult)}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Spoken transcript appears here (or type to test Match Check)..."
                  className="lesson-input"
                />
              </div>

              {aiCoachError && (
                <div role="alert" className="feedback retry sm:flex sm:items-center sm:justify-between" data-testid="speech-error">
                  <p className="font-semibold">{aiCoachError}</p>
                  {!hasAiKey && (
                    <button type="button" onClick={openSettings} className="quiet-button shrink-0">
                      Add Key
                    </button>
                  )}
                </div>
              )}

              {aiCoachResult && (
                <div className="p-4 rounded-2xl bg-brand-purple/10 border border-brand-purple/25 text-sm space-y-1.5" data-testid="ai-coach-result">
                  <p className="font-extrabold text-brand-purple dark:text-violet-300">
                    AI Coach Acoustic Feedback — Pronunciation {aiCoachResult.pronunciation_score}/100 • Intonation{' '}
                    {aiCoachResult.intonation_score}/100
                  </p>
                  <p>{aiCoachResult.pronunciation_feedback}</p>
                  <p>{aiCoachResult.intonation_feedback}</p>
                </div>
              )}
            </div>
          )}

          {/* Feedback Banner */}
          {gradeResult && (
            <div
              data-testid="grade-feedback"
              role="status"
              className={`feedback ${gradeResult.correct ? '' : 'retry'}`}
            >
              <div className="feedback-title">
                {gradeResult.correct ? (
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Lightbulb className="w-5 h-5" aria-hidden="true" />
                )}
                <span>{gradeResult.correct ? 'Tepat' : 'Belum tepat, ini bedanya'}</span>
                <span className="ml-auto text-xs font-bold opacity-80">{gradeResult.label}</span>
              </div>
              {!gradeResult.correct && (
                <dl>
                  <dt>Jawabanmu</dt>
                  <dd lang="en">{gradeResult.userDisplay}</dd>
                  <dt>Yang tepat</dt>
                  <dd lang="en">{gradeResult.expectedDisplay}</dd>
                </dl>
              )}
              {gradeResult.correct && <p className="font-semibold">{gradeResult.feedback}</p>}
              {gradeResult.wordDiff && gradeResult.wordDiff.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Kecocokan kata dengan transkrip">
                  {gradeResult.wordDiff.map((w, i) => (
                    <span
                      key={`${w.targetWord}-${i}`}
                      className={`px-2 py-0.5 rounded-md text-sm font-bold ${
                        w.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                          : w.status === 'close'
                            ? 'bg-amber-500/25 text-amber-800 dark:text-amber-200'
                            : 'bg-rose-500/20 text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      {w.targetWord}
                    </span>
                  ))}
                </div>
              )}
              {currentEx.explanation && (
                <p>
                  <b>Kenapa: </b>
                  {currentEx.explanation}
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            {!gradeResult ? (
              <button
                type="button"
                data-testid="check-answer-btn"
                onClick={handleCheckAnswer}
                className="button button-primary w-full sm:w-auto"
              >
                Periksa jawaban
              </button>
            ) : !settings.unlimitedHearts && (stats?.hearts ?? 5) <= 0 ? (
                <div
                  data-testid="out-of-hearts-banner"
                  className="feedback retry w-full sm:flex sm:items-center sm:justify-between"
                >
                  <span className="font-bold text-sm">Out of hearts (0/5)! Practice in Mistake Vault or refill in Shop to continue.</span>
                  <Link href="/quests" className="button button-primary shrink-0">
                    Refill Hearts
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="next-exercise-btn"
                  onClick={handleNext}
                  className="button button-primary w-full sm:w-auto"
                >
                  {idx + 1 < exercises.length ? 'Lanjut' : 'Selesaikan pelajaran'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
          </div>
        </div>
      )}

      {/* Phase 3: Stage Completed */}
      {phase === 'completed' && (
        <div data-testid="stage-complete-card" className="lesson-card overflow-hidden">
          <div className="finish-hero">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-white/40 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>
            <h2>Stage {stage.stageNumber} Complete!</h2>
            <p className="font-semibold mt-1" lang="en">
              {stage.title} ({stage.cefrPlus})
            </p>
          </div>

          <div className="finish-stats">
            <div>
              <b data-testid="finish-accuracy">
                {correctCount}/{resultsLog.length}
              </b>
              <span>jawaban tepat</span>
            </div>
            <div>
              <b>{completionSummary ? `+${completionSummary.earnedXp}` : '–'}</b>
              <span>XP</span>
            </div>
            <div>
              <b>{completionSummary ? `+${completionSummary.earnedGems}` : '–'}</b>
              <span>Permata</span>
            </div>
            <div>
              <b>{completionSummary ? `${completionSummary.crowns}/5` : '–'}</b>
              <span>Mahkota</span>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-5">
            {missed.length > 0 ? (
              <section aria-labelledby="missed-title" className="space-y-3" data-testid="missed-recap">
                <h3 id="missed-title" className="font-extrabold">
                  {missed.length} hal untuk dikuatkan lagi
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Jawaban ini tersimpan di Ulangi &amp; ingat, jadi kamu bisa melatihnya lagi nanti.
                </p>
                {missed.map((m) => (
                  <div key={m.id} className="feedback retry">
                    <p className="font-bold">{m.prompt}</p>
                    <dl>
                      <dt>Jawabanmu</dt>
                      <dd lang="en">{m.userAnswer}</dd>
                      <dt>Yang tepat</dt>
                      <dd lang="en">{m.expectedAnswer}</dd>
                    </dl>
                    {m.explanation && <p>{m.explanation}</p>}
                  </div>
                ))}
                <Link href="/review" className="text-link" data-testid="go-review-link">
                  <RotateCcw className="w-4 h-4" aria-hidden="true" /> Latih di Ulangi &amp; ingat
                </Link>
              </section>
            ) : (
              resultsLog.length > 0 && (
                <p className="text-center font-semibold text-brand-green dark:text-emerald-300">
                  Semua jawaban tepat. Kerja yang rapi.
                </p>
              )
            )}

            {extraMessage && (
              <div role="status" className="p-3 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm font-semibold">
                {extraMessage}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                data-testid="next-stage-btn"
                onClick={() => router.push(`/stage/${Math.min(500, stageId + 1)}`)}
                className="button button-primary"
              >
                Next Stage ({Math.min(500, stageId + 1)})
              </button>
              <Link href="/" className="button button-ghost" data-testid="back-to-path-link">
                Back to Path
              </Link>
              <button
                type="button"
                disabled={extraLoading}
                data-testid="ai-extra-practice-btn"
                onClick={handleAiExtraPractice}
                className="text-link"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {extraLoading ? 'Generating...' : 'AI Extra Practice'}
                {!hasAiKey && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Key className="w-3 h-3" aria-hidden="true" /> Needs API key
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
