'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  History,
  Loader2,
  Radio,
  Settings,
  AudioWaveform,
} from 'lucide-react';
import { AudioSpeechAnalysis, LiveMessage } from '@/lib/types';
import { playPhraseAudio } from '@/lib/audio-player';
import { VoiceRecorder } from '@/lib/audio';

import { getApiHeaders } from '@/lib/settings';
import { transcribeRecording } from '@/lib/transcribe';
import { useApp } from '@/components/AppContext';

const MODES = [
  'Free Talk',
  'Roleplay Scenarios',
  'Pronunciation Shadowing Drill',
] as const;

const ROLEPLAY_SCENARIOS = [
  'Daily Standup',
  'Tech Interview',
  'Client Negotiation',
  'Casual Hangout',
  'Debate Club',
  'Coffee Shop',
  'Startup Demo Pitch',
  'Travel & Customs',
];

const SHADOW_PHRASES = [
  'I think we should thoroughly evaluate the architectural trade-offs before committing.',
  'Could you walk me through the root cause of yesterday’s latency spike?',
  'Not only did we cut latency in half, we also doubled reliability.',
  'Although the timeline is tight, I’m confident we can hit the milestone.',
];

interface SavedSession {
  id: number;
  scenarioTitle: string;
  avgFluencyScore: number;
  createdAt: string;
}

export default function LiveCoachPage() {
  const { settings, refreshStats, openSettings, hasAiKey } = useApp();

  const [mode, setMode] = useState<(typeof MODES)[number]>('Free Talk');
  const [scenario, setScenario] = useState('Tech Interview');
  const [shadowPhraseIdx, setShadowPhraseIdx] = useState(0);
  const [handsFree, setHandsFree] = useState(false);

  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [pastSessions, setPastSessions] = useState<SavedSession[]>([]);

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [manualText, setManualText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [whisperStatus, setWhisperStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(18).fill(15));

  // Inline Shadowing re-record on any Native Upgrade card
  const [shadowingMsgId, setShadowingMsgId] = useState<string | null>(null);
  const [shadowResults, setShadowResults] = useState<Record<string, AudioSpeechAnalysis>>({});

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const shadowRecorderRef = useRef<VoiceRecorder | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    fetch('/api/live-tutor')
      .then((r) => r.json())
      .then((d) => setPastSessions(d.sessions || []))
      .catch(() => {});
    return () => {
      stopVisualizer();
      recorderRef.current?.cleanup();
      shadowRecorderRef.current?.cleanup();
    };
  }, []);

  const stopVisualizer = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setAudioLevels(Array(18).fill(15));
  };

  const attachVisualizer = (stream: MediaStream) => {
    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 18 }, (_, i) => {
          const val = data[i % data.length] || 0;
          return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
        });
        setAudioLevels(bars);
        animFrameRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore visualizer errors
    }
  };

  const sendTurn = async (text: string, audio?: { base64: string; mimeType: string } | null) => {
    const clean = text.trim();
    if (!clean && !audio?.base64) return;
    setError(null);
    setAnalyzing(true);

    const userMsg: LiveMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean || '(Listening to your voice recording...)',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      heardNativeAudio: Boolean(audio?.base64),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInterimText('');
    setManualText('');

    try {
      const activeScenario =
        mode === 'Roleplay Scenarios'
          ? scenario
          : mode === 'Pronunciation Shadowing Drill'
          ? 'Shadowing Drill'
          : 'Free Talk';

      const res = await fetch('/api/live-tutor', {
        method: 'POST',
        headers: getApiHeaders(settings),
        body: JSON.stringify({
          userMessage: clean,
          audioBase64: audio?.base64 || '',
          audioMimeType: audio?.mimeType || 'audio/webm',
          mode,
          scenario: activeScenario,
          accent: settings.tutorAccent,
          targetShadowPhrase:
            mode === 'Pronunciation Shadowing Drill' ? SHADOW_PHRASES[shadowPhraseIdx] : '',
          sessionId,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Live tutor failed');

      setSessionId(data.sessionId);

      const updatedWithFeedback = nextHistory.map((m) =>
        m.id === userMsg.id
          ? {
              ...m,
              text: data.feedback.transcript_heard || clean || '(Voice Turn)',
              feedback: data.feedback,
              heardNativeAudio: data.heardNativeAudio,
            }
          : m
      );

      const aiMsg: LiveMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.feedback.ai_reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages([...updatedWithFeedback, aiMsg]);
      await refreshStats();

      playPhraseAudio(data.feedback.ai_reply, {
        rate: settings.speechRate,
        voiceName: settings.ttsVoice,
        accent: settings.tutorAccent,
        onEnd: () => {
          if (handsFree) startMic();
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze speech');
    } finally {
      setAnalyzing(false);
    }
  };

  const startMic = async () => {
    if (typeof window === 'undefined') return;
    setError(null);
    setWhisperStatus(null);
    setInterimText('');
    setIsListening(true);

    // 1. Native MediaRecorder for raw audio (used for both Gemini Audio & Offline Whisper)
    try {
      const rec = new VoiceRecorder();
      const stream = await rec.start();
      recorderRef.current = rec;
      attachVisualizer(stream);
    } catch (err) {
      recorderRef.current = null;
      if (settings.sttEngine !== 'web_speech') {
        setIsListening(false);
        setError(
          err instanceof Error
            ? `Microphone access failed for Offline Whisper: ${err.message}`
            : 'Microphone access is required for Offline Whisper.'
        );
        return;
      }
    }

    // 2. When Offline Whisper is selected, skip Web Speech API and transcribe locally on stop
    if (settings.sttEngine !== 'web_speech') {
      setInterimText('Sedang merekam untuk transkripsi…');
      return;
    }

    // 3. Default: Live Web Speech interim preview
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const recognition = new SpeechRec();
      recognition.lang = settings.tutorAccent === 'UK English' ? 'en-GB' : 'en-US';
      recognition.interimResults = true;
      recognition.continuous = true;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let preview = '';
        for (let i = 0; i < event.results.length; i++) {
          preview += event.results[i][0].transcript + ' ';
        }
        setInterimText(preview.trim());
      };
      recognition.onerror = () => {};
      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        // ignore
      }
    }
  };

  const stopMic = async () => {
    setIsListening(false);
    stopVisualizer();
    recognitionRef.current?.stop();
    const audio = await recorderRef.current?.stop();

    if (settings.sttEngine !== 'web_speech') {
      if (!audio?.blob) {
        setInterimText('');
        setError('Recording was too short. Hold and speak for at least a second.');
        return;
      }
      setAnalyzing(true);
      setWhisperStatus('Transcribing locally with Offline Whisper...');
      try {
        const result = await transcribeRecording(audio.blob, settings, (ev) => {
          if (ev.message) setWhisperStatus(ev.message);
        });
        setWhisperStatus(null);
        setAnalyzing(false);
        if (!result.text) {
          setInterimText('');
          setError('Offline Whisper did not detect speech. Try speaking closer to the mic.');
          return;
        }
        setInterimText(result.text);
        await sendTurn(result.text, audio);
      } catch (err) {
        setWhisperStatus(null);
        setAnalyzing(false);
        setInterimText('');
        setError(
          err instanceof Error ? err.message : 'Offline Whisper transcription failed.'
        );
      }
      return;
    }

    await sendTurn(interimText, audio);
  };

  const toggleShadowRecord = async (msgId: string, targetPhrase: string) => {
    if (shadowingMsgId === msgId) {
      setShadowingMsgId(null);
      const audio = await shadowRecorderRef.current?.stop();
      if (audio) {
        try {
          const res = await fetch('/api/analyze-speech', {
            method: 'POST',
            headers: getApiHeaders(settings),
            body: JSON.stringify({
              targetSentence: targetPhrase,
              audioBase64: audio.base64,
              audioMimeType: audio.mimeType,
              accent: settings.tutorAccent,
              source: 'live_tutor',
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setShadowResults((prev) => ({ ...prev, [msgId]: data.analysis }));
          }
        } catch {
          // ignore
        }
      }
    } else {
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        shadowRecorderRef.current = rec;
        setShadowingMsgId(msgId);
      } catch {
        setError('Microphone access is required for Shadowing.');
      }
    }
  };

  return (
    <div className="lp-page grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="live-page">
      <div className="lg:col-span-8 space-y-5">
        {/* Header & Mode Selector */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <AudioWaveform className="w-4 h-4" aria-hidden="true" /> Tutor percakapan
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight mt-1">
                Ngobrol bahasa Inggris dengan tutor AI
              </h1>
          {!hasAiKey && (
            <div className="mt-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-700 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
              <span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 font-black mr-2">Needs API key</span>
                AI Live Tutor is an optional Gemini feature. All 500 stages, Phoneme Lab, SRS Mistake Vault, and 36 exam MCQ banks work 100% offline without a key.
              </span>
              <button type="button" onClick={openSettings} className="px-3 py-1 rounded-lg bg-amber-500 text-white font-black">
                Add Gemini Key
              </button>
            </div>
          )}
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                AI literally listens to your raw voice to coach intonation, pitch contour, word stress, rhythm & fluency.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHandsFree(!handsFree)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                handsFree
                  ? 'bg-brand-green/15 border-brand-green text-brand-green'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {handsFree ? 'Hands-Free ON' : 'Push-to-Talk'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setMessages([]);
                  setSessionId(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                  mode === m
                    ? 'border-brand-blue bg-brand-blue/15 text-brand-blue'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {mode === 'Roleplay Scenarios' && (
            <div className="flex flex-wrap gap-2">
              {ROLEPLAY_SCENARIOS.map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScenario(sc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    scenario === sc
                      ? 'bg-brand-purple text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          )}

          {mode === 'Pronunciation Shadowing Drill' && (
            <div className="p-4 rounded-2xl bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase text-brand-blue">Target Shadowing Phrase</p>
                <p className="text-sm font-bold mt-0.5">{SHADOW_PHRASES[shadowPhraseIdx]}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    playPhraseAudio(SHADOW_PHRASES[shadowPhraseIdx], {
                      rate: settings.speechRate,
                      voiceName: settings.ttsVoice,
                      accent: settings.tutorAccent,
                    })
                  }
                  className="p-2.5 rounded-xl bg-brand-blue text-white"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShadowPhraseIdx((i) => (i + 1) % SHADOW_PHRASES.length)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Conversation Stream */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 min-h-[340px] max-h-[560px] overflow-y-auto space-y-5">
          {messages.length === 0 && (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <Mic className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-sm font-bold">Tap the mic, speak naturally, then tap Stop to send your raw voice.</p>
              <p className="text-xs">Gemini hears your actual intonation, pitch rise/fall, word stress, and hesitation.</p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className="space-y-3">
              <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'bg-brand-blue text-white rounded-br-sm'
                      : 'bg-slate-100 dark:bg-slate-800 rounded-bl-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-xs font-black uppercase opacity-75">
                      {msg.role === 'user'
                        ? msg.heardNativeAudio
                          ? 'You • Native Audio Heard'
                          : 'You'
                        : 'AI Tutor'}{' '}
                      • {msg.timestamp}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() =>
                          playPhraseAudio(msg.text, {
                            rate: settings.speechRate,
                            voiceName: settings.ttsVoice,
                            accent: settings.tutorAccent,
                          })
                        }
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="font-medium leading-relaxed">{msg.text}</p>
                </div>
              </div>

              {/* ELSA 5-Skill + Intonation Feedback Card */}
              {msg.role === 'user' && msg.feedback && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3.5 text-xs">
                  {/* 5-Skill Scorecard */}
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { k: 'Pronun.', v: msg.feedback.scores.pronunciation },
                      { k: 'Intonation', v: msg.feedback.scores.intonation },
                      { k: 'Fluency', v: msg.feedback.scores.fluency },
                      { k: 'Grammar', v: msg.feedback.scores.grammar },
                      { k: 'Vocab', v: msg.feedback.scores.vocabulary },
                    ].map((s) => (
                      <div
                        key={s.k}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center"
                      >
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold truncate">{s.k}</p>
                        <p className={`text-sm font-black ${s.v >= 80 ? 'text-brand-green' : s.v >= 65 ? 'text-amber-500' : 'text-brand-red'}`}>
                          {s.v}%
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Intonation & Stress Human-Tutor Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-brand-blue/10 border border-brand-blue/20">
                      <p className="text-xs font-black uppercase text-brand-blue">Intonation & Pitch</p>
                      <p className="mt-0.5 text-slate-700 dark:text-slate-200">
                        {msg.feedback.pronunciation_analysis.intonation_note}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-brand-purple/10 border border-brand-purple/20">
                      <p className="text-xs font-black uppercase text-brand-purple">Word Stress & Rhythm</p>
                      <p className="mt-0.5 text-slate-700 dark:text-slate-200">
                        {msg.feedback.pronunciation_analysis.stress_rhythm_note}
                      </p>
                    </div>
                  </div>

                  {/* Word Breakdown */}
                  {msg.feedback.pronunciation_analysis.word_breakdown?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.feedback.pronunciation_analysis.word_breakdown.map((w, idx) => (
                        <span
                          key={idx}
                          className={`px-2 py-0.5 rounded-md font-bold ${
                            w.status === 'accurate'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : w.status === 'needs_work'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-red-500/15 text-red-500'
                          }`}
                        >
                          {w.word}
                          {w.phoneticHint ? ` (${w.phoneticHint})` : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Grammar */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-start gap-2">
                    {msg.feedback.grammar_correction.has_error ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold">Grammar: </span>
                      {msg.feedback.grammar_correction.has_error ? (
                        <>
                          <span className="line-through text-red-500 mr-1.5">
                            {msg.feedback.grammar_correction.original_phrase}
                          </span>
                          <span className="font-bold text-brand-green">
                            {msg.feedback.grammar_correction.corrected_phrase}
                          </span>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5">{msg.feedback.grammar_correction.explanation}</p>
                        </>
                      ) : (
                        <span className="text-brand-green font-semibold">
                          Clean! {msg.feedback.grammar_correction.explanation}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Native Upgrade + Hear & Shadow */}
                  <div className="p-3.5 rounded-xl bg-brand-green/10 border border-brand-green/25 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-black uppercase text-brand-green">Native Upgrade</p>
                        <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                          &ldquo;{msg.feedback.native_upgrade.natural_phrase}&rdquo;
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">{msg.feedback.native_upgrade.why_it_sounds_native}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            playPhraseAudio(msg.feedback!.native_upgrade.natural_phrase, {
                              rate: settings.speechRate,
                              voiceName: settings.ttsVoice,
                              accent: settings.tutorAccent,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-green text-white font-bold"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Hear Native
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleShadowRecord(msg.id, msg.feedback!.native_upgrade.natural_phrase)
                          }
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-white ${
                            shadowingMsgId === msg.id ? 'bg-brand-red animate-pulse' : 'bg-brand-blue'
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {shadowingMsgId === msg.id ? 'Stop & Score' : 'Shadow It'}
                        </button>
                      </div>
                    </div>

                    {shadowResults[msg.id] && (
                      <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-brand-green/30 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-brand-green">
                          Shadow Match: {shadowResults[msg.id].overall_score}% (Intonation {shadowResults[msg.id].intonation_score}%)
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{shadowResults[msg.id].intonation_feedback}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {analyzing && (
            <div className="flex items-center gap-2 text-xs font-bold text-brand-blue">
              <Loader2 className="w-4 h-4 animate-spin" />
              Listening to your voice & evaluating intonation, stress, grammar...
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="feedback retry !flex items-center justify-between gap-3 text-sm font-semibold">
            <span data-testid="live-error">
              {/API_KEY/.test(error)
                ? 'Tutor AI memerlukan kunci Gemini. Tambahkan di Pengaturan → Tutor AI. Pelajaran, latihan bicara, dan ujian tetap bisa dipakai tanpa kunci.'
                : error}
            </span>
            {/API_KEY/.test(error) && (
              <button
                type="button"
                onClick={openSettings}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-blue text-white font-bold shrink-0"
              >
                <Settings className="w-3.5 h-3.5" /> Settings
              </button>
            )}
          </div>
        )}

        {/* Waveform Visualizer & Controls */}
        <div className="lesson-card p-5 space-y-4" data-testid="live-controls">
          <div className="speak-stage !py-6">
            <div className="h-12 flex items-center justify-center gap-1.5" aria-hidden="true">
              {audioLevels.map((lvl, i) => (
                <div
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-75 ${
                    isListening ? 'bg-brand-coral' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  style={{ height: `${Math.max(15, lvl)}%` }}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={analyzing}
              data-testid="live-mic-button"
              data-state={analyzing ? 'processing' : isListening ? 'recording' : 'ready'}
              aria-label={isListening ? 'Berhenti merekam dan kirim' : 'Mulai merekam'}
              onClick={isListening ? stopMic : startMic}
              className="mic-button"
            >
              {analyzing ? (
                <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
              ) : isListening ? (
                <MicOff className="w-9 h-9" aria-hidden="true" />
              ) : (
                <Mic className="w-10 h-10" aria-hidden="true" />
              )}
            </button>
            <p className="mic-state" role="status" data-testid="live-mic-state">
              {whisperStatus
                ? whisperStatus
                : analyzing
                  ? 'Tutor sedang mendengarkan rekamanmu…'
                  : isListening
                    ? 'Merekam. Tekan lagi untuk mengirim.'
                    : 'Tekan mikrofon untuk mulai bicara.'}
            </p>
            {interimText && !whisperStatus && (
              <p className="font-display italic text-xl" lang="en">&ldquo;{interimText}&rdquo;</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendTurn(manualText, null);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              aria-label="Ketik pesan untuk tutor"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Speak with mic for true audio grading, or type here..."
              className="lesson-input flex-1"
            />
            <button
              type="submit"
              aria-label="Kirim pesan"
              data-testid="live-send-btn"
              disabled={!manualText.trim() || analyzing}
              className="w-[52px] h-[52px] shrink-0 grid place-items-center rounded-full bg-brand-green text-white disabled:opacity-40"
            >
              <Send className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      {/* Right Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-black text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-blue" />
            How Multimodal Audio AI Works
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            When you tap the mic, LinguaPulse records your real <code className="px-1 rounded bg-slate-100 dark:bg-slate-800">audio/webm</code> voice blob and sends it directly to Gemini 2.5 Flash alongside live preview text—so your tutor hears your real pitch rise/fall, stress, and hesitations.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-black text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-brand-purple" />
            Recent Live Sessions
          </h2>
          {pastSessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No recorded sessions yet.</p>
          ) : (
            <div className="space-y-2.5">
              {pastSessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{s.scenarioTitle}</p>
                    <p className="text-xs text-slate-400">{new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-brand-blue/15 text-brand-blue font-black text-xs shrink-0">
                    {s.avgFluencyScore}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
