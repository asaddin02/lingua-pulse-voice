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
              <span className="text-xs font-bold text-slate-500">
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
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-brand-blue font-black text-sm uppercase tracking-wider">
              <BookOpen className="w-4 h-4" /> Bekal sebelum latihan
            </div>
            <button
              type="button"
              onClick={() => setShowIndonesian((v) => !v)}
              className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              Arti Indonesia · {showIndonesian ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-black">{stage.tips.grammarTitle}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{stage.tips.grammarSummary}</p>
            {stage.tips.grammarFormula && (
              <div className="px-3.5 py-2 rounded-xl bg-brand-blue/10 text-brand-blue text-xs font-mono font-bold">
                Pola · {stage.tips.grammarFormula}
              </div>
            )}
            {showIndonesian && stage.tips.indonesianNote && (
              <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-3.5 py-2 rounded-xl font-semibold">
                {stage.tips.indonesianNote}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Kosakata untuk latihan ({stage.tips.vocab.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {stage.tips.vocab.map((v) => (
                <div
                  key={v.word}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm">{v.word}</span>
                    {showIndonesian && (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        ID: {v.glossId}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{v.example}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              data-testid="start-lesson-btn"
              onClick={() => setPhase('playing')}
              className="px-6 py-3 rounded-2xl bg-brand-green text-white font-black text-sm border-b-4 border-brand-greenDark active:border-b-0 active:translate-y-0.5 transition"
            >
              Mulai {exercises.length} soal
            </button>
          </div>
        </div>
      )}

      {/* Phase 2: Interactive Exercise Loop */}
      {phase === 'playing' && currentEx && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>
                Exercise {idx + 1} of {exercises.length} •{' '}
                <span className="uppercase">{currentEx.type.replace(/_/g, ' ')}</span>
              </span>
              {currentEx.isReview && (
                <span className="px-2 py-0.5 rounded-md bg-brand-purple/15 text-brand-purple font-black">
                  Spaced Review (Stage {currentEx.reviewFromStage})
                </span>
              )}
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-brand-green transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <p className="text-base font-extrabold" data-testid="exercise-prompt">
            {currentEx.prompt}
          </p>

          {!isLegendaryMode && currentEx.hint && (
            <p className="text-xs text-slate-500 font-semibold">Hint: {currentEx.hint}</p>
          )}

          {/* 1. WORD BANK */}
          {currentEx.type === 'word_bank' && (
            <div className="space-y-4">
              <div className="min-h-[56px] p-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-wrap gap-2">
                {selectedTiles.length === 0 && (
                  <span className="text-xs text-slate-400 font-semibold self-center">
                    Tap word tiles below in order...
                  </span>
                )}
                {selectedTiles.map((tile, i) => (
                  <button
                    key={`${tile}-${i}`}
                    type="button"
                    disabled={Boolean(gradeResult)}
                    onClick={() => setSelectedTiles((prev) => prev.filter((_, j) => j !== i))}
                    className="px-3 py-1.5 rounded-xl bg-brand-blue text-white text-sm font-bold"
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
                      className="px-3.5 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-sm font-bold hover:border-brand-blue disabled:opacity-40"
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
                    <p className="text-[11px] font-black uppercase tracking-wider text-brand-purple">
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
                  onClick={() => handlePlayAudio(currentEx.targetSentence)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-brand-blue text-white font-bold text-sm"
                >
                  <Volume2 className="w-4 h-4" /> Play Target Word
                </button>
              )}
              <div className="space-y-2">
                {(currentEx.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(gradeResult)}
                    onClick={() => setSelectedOption(opt)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-sm font-bold transition ${
                      selectedOption === opt
                        ? 'border-brand-blue bg-brand-blue/10 text-brand-blue'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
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
                        className={`w-full px-3 py-2.5 rounded-xl border-2 text-xs font-bold text-left ${
                          isMatched
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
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
                          className={`w-full px-3 py-2.5 rounded-xl border-2 text-xs font-bold text-left ${
                            isMatched
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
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
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 inline-flex items-center gap-1"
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
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handlePlayAudio(currentEx.targetSentence)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-brand-blue text-white font-bold text-sm"
              >
                <Volume2 className="w-4 h-4" /> Listen to Sentence
              </button>
              <input
                type="text"
                disabled={Boolean(gradeResult)}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type what you hear..."
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm font-semibold"
              />
            </div>
          )}

          {currentEx.type === 'speak_phrase' && !gradeResult && /^s\d+-/.test(currentEx.id) && (
            <details key={currentEx.id} className="rounded-2xl border p-3">
              <summary className="cursor-pointer font-bold">Latihan dengan terjemahan, suara contoh, dan koreksi</summary>
              <iframe ref={practiceFrame} title="Latihan bicara" loading="lazy" allow="microphone"
                src={(process.env.NEXT_PUBLIC_APP_BASE_PATH || '')+'/practice/index.html?embed=1#'+encodeURIComponent(currentEx.id)}
                className="w-full h-[560px] border-0 mt-3" />
            </details>
          )}
          {/* 6. SPEAK PHRASE (Free Local Match Check + Optional AI Coach) */}
          {currentEx.type === 'speak_phrase' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-base font-black">&ldquo;{currentEx.targetSentence}&rdquo;</p>
                {currentEx.indonesianGloss && showIndonesian && !isLegendaryMode && (
                  <details><summary className="cursor-pointer text-xs font-bold">Lihat arti bahasa Indonesia</summary>
                    <p className="pt-1 text-sm">{currentEx.indonesianGloss}</p>
                  </details>
                )}
                {currentEx.phoneticTip && !isLegendaryMode && (
                  <p className="text-xs text-slate-500 font-semibold">{currentEx.phoneticTip}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(currentEx.targetSentence)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear Model
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(gradeResult) || whisperTranscribing}
                    onClick={startLocalSpeechCheck}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-black disabled:opacity-50 ${
                      listening && settings.sttEngine !== 'web_speech'
                        ? 'bg-rose-500 animate-pulse'
                        : 'bg-brand-green'
                    }`}
                  >
                    {whisperTranscribing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Transcribing...
                      </>
                    ) : listening ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        {settings.sttEngine !== 'web_speech' ? 'Stop & Transcribe' : 'Listening...'}
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        {settings.sttEngine !== 'web_speech'
                          ? 'Rekam dengan Whisper'
                          : 'Speak (Free Local Match Check)'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={aiCoachLoading}
                    onClick={handleAiCoachFeedback}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiCoachLoading ? 'Analyzing...' : 'Get AI coach feedback'}
                    {!hasAiKey && (
                      <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-[10px] font-black">
                        Needs API key
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {whisperStatus && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue text-xs font-bold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{whisperStatus}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Local Transcript (Match Check — not an acoustic pronunciation score):
                </label>
                <input
                  type="text"
                  disabled={Boolean(gradeResult)}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Spoken transcript appears here (or type to test Match Check)..."
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              {aiCoachError && (
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-between gap-2">
                  <span>{aiCoachError}</span>
                  {!hasAiKey && (
                    <button
                      type="button"
                      onClick={openSettings}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-black shrink-0"
                    >
                      Add Key
                    </button>
                  )}
                </div>
              )}

              {aiCoachResult && (
                <div className="p-3.5 rounded-2xl bg-brand-purple/10 border border-brand-purple/20 text-xs space-y-1">
                  <p className="font-black text-brand-purple">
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
              className={`p-4 rounded-2xl border space-y-2 ${
                gradeResult.correct
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-sm">
                {gradeResult.correct ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
                <span>{gradeResult.label}</span>
              </div>
              <p className="text-xs font-semibold">{gradeResult.feedback}</p>
              {gradeResult.wordDiff && gradeResult.wordDiff.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {gradeResult.wordDiff.map((w, i) => (
                    <span
                      key={`${w.targetWord}-${i}`}
                      className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                        w.status === 'correct'
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : w.status === 'close'
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {w.targetWord}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs opacity-85">{currentEx.explanation}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            {!gradeResult ? (
              <button
                type="button"
                data-testid="check-answer-btn"
                onClick={handleCheckAnswer}
                className="px-6 py-3 rounded-2xl bg-brand-green text-white font-black text-sm border-b-4 border-brand-greenDark active:border-b-0 active:translate-y-0.5 transition"
              >
                Check Answer
              </button>
            ) : !settings.unlimitedHearts && (stats?.hearts ?? 5) <= 0 ? (
                <div
                  data-testid="out-of-hearts-banner"
                  className="flex flex-wrap items-center justify-between gap-3 w-full p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-black"
                >
                  <span>Out of hearts (0/5)! Practice in Mistake Vault or refill in Shop to continue.</span>
                  <Link href="/quests" className="px-3 py-1.5 rounded-xl bg-rose-500 text-white">
                    Refill Hearts
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="next-exercise-btn"
                  onClick={handleNext}
                  className="px-6 py-3 rounded-2xl bg-brand-blue text-white font-black text-sm"
                >
                  {idx + 1 < exercises.length ? 'Continue' : 'Finish Stage'}
                </button>
              )}
          </div>
        </div>
      )}

      {/* Phase 3: Stage Completed */}
      {phase === 'completed' && (
        <div
          data-testid="stage-complete-card"
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5 shadow-sm"
        >
          <div className="w-16 h-16 mx-auto rounded-3xl bg-brand-green/15 text-brand-green flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-2xl font-black">Stage {stage.stageNumber} Complete!</h2>
            <p className="text-sm text-slate-500 font-semibold mt-1">
              {stage.title} ({stage.cefrPlus})
            </p>
          </div>

          {completionSummary && (
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="p-3 rounded-2xl bg-amber-500/10">
                <p className="text-xl font-black text-amber-500">+{completionSummary.earnedXp}</p>
                <p className="text-[11px] font-bold text-slate-500">XP</p>
              </div>
              <div className="p-3 rounded-2xl bg-sky-500/10">
                <p className="text-xl font-black text-brand-blue">+{completionSummary.earnedGems}</p>
                <p className="text-[11px] font-bold text-slate-500">Gems</p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-500/10">
                <p className="text-xl font-black text-brand-green">{completionSummary.crowns}/5</p>
                <p className="text-[11px] font-bold text-slate-500">Crowns</p>
              </div>
            </div>
          )}

          {extraMessage && (
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold max-w-lg mx-auto">
              {extraMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push(`/stage/${Math.min(500, stageId + 1)}`)}
              className="px-6 py-3 rounded-2xl bg-brand-green text-white font-black text-sm"
            >
              Next Stage ({Math.min(500, stageId + 1)})
            </button>
            <button
              type="button"
              disabled={extraLoading}
              onClick={handleAiExtraPractice}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs"
            >
              <Sparkles className="w-4 h-4" />
              {extraLoading ? 'Generating...' : 'AI Extra Practice'}
              {!hasAiKey && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-[10px] font-black">
                  <Key className="w-2.5 h-2.5" /> Needs API key
                </span>
              )}
            </button>
            <Link
              href="/"
              className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 font-bold text-xs"
            >
              Back to Path
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
