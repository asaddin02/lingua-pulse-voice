'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Key,
  Volume2,
  Gauge,
  Target,
  Globe,
  Eye,
  EyeOff,
  Check,
  Heart,
  Music,
  Mic,
  Server,
  Download,
  Loader2,
} from 'lucide-react';
import { AppSettings, SttEngine, TtsEngine } from '@/lib/types';
import { isWhisperModelLoaded, preloadWhisperModel } from '@/lib/whisper-browser';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

const STT_OPTIONS: Array<{
  id: SttEngine;
  title: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'web_speech',
    title: 'Web Speech API',
    badge: 'Default',
    description: 'Instant built-in browser speech recognition. Zero download required.',
  },
  {
    id: 'whisper_browser',
    title: 'Offline Whisper (Browser)',
    badge: '~40–75MB',
    description:
      'One-time download of whisper-tiny.en (q8 WASM/WebGPU). Works 100% offline in your browser after caching.',
  },
  {
    id: 'local_server',
    title: 'Local Neural Server',
    badge: 'Optional',
    description:
      'Connects to optional services/speech-engine/ for local neural STT, Kokoro TTS & Acoustic Phoneme GOP scoring.',
  },
];

const TTS_OPTIONS: Array<{
  id: TtsEngine;
  title: string;
  description: string;
}> = [
  {
    id: 'browser',
    title: 'Browser TTS',
    description: 'Instant built-in speech synthesis voices.',
  },
  {
    id: 'local_server',
    title: 'Local Neural Server (Kokoro)',
    description: 'Uses optional services/speech-engine/ for Kokoro neural TTS.',
  },
];

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSave,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showKey, setShowKey] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Explicit on-demand Whisper preload state (never triggers automatically)
  const [whisperLoading, setWhisperLoading] = useState(false);
  const [whisperReady, setWhisperReady] = useState(false);
  const [whisperStatus, setWhisperStatus] = useState<string | null>(null);
  const [whisperProgress, setWhisperProgress] = useState<number | null>(null);
  const [whisperError, setWhisperError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
    setWhisperReady(isWhisperModelLoaded());
  }, [settings, isOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.startsWith('en'));
      setVoices(all);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  if (!isOpen) return null;

  const handlePreloadWhisper = async () => {
    setWhisperLoading(true);
    setWhisperError(null);
    setWhisperProgress(0);
    setWhisperStatus('Initializing Offline Whisper...');
    try {
      await preloadWhisperModel((ev) => {
        if (ev.message) setWhisperStatus(ev.message);
        if (typeof ev.progress === 'number') setWhisperProgress(ev.progress);
      });
      setWhisperReady(true);
      setWhisperProgress(100);
      setWhisperStatus('Offline Whisper cached & ready!');
    } catch (err) {
      setWhisperError(
        err instanceof Error ? err.message : 'Could not download Offline Whisper model.'
      );
      setWhisperStatus(null);
    } finally {
      setWhisperLoading(false);
    }
  };

  const handleSave = async () => {
    onSave({
      ...draft,
      localSpeechUrl: draft.localSpeechUrl.trim(),
    });
    try {
      await fetch('/api/stats', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dailyXpGoal: draft.dailyXpGoal }),
      });
    } catch {
      // ignore
    }
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 500);
  };

  const needsLocalServerUrl =
    draft.sttEngine === 'local_server' || draft.ttsEngine === 'local_server';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-extrabold tracking-tight">Settings & BYOK</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              <Key className="w-4 h-4 text-brand-blue" />
              Gemini API Key Override (Optional)
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Stored locally in your browser. Powers Multimodal Audio listening, lessons, and 36 exam simulators.
            </p>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draft.geminiApiKey}
                onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                placeholder="AIzaSy... (leave blank to use .env.local)"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Speech Recognition (STT Engine) */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
              <Mic className="w-4 h-4 text-brand-green" />
              Speech Recognition (STT Engine)
            </label>
            <div className="space-y-2">
              {STT_OPTIONS.map((opt) => {
                const selected = draft.sttEngine === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, sttEngine: opt.id })}
                    className={`w-full text-left p-3 rounded-2xl border-2 transition ${
                      selected
                        ? 'border-brand-blue bg-brand-blue/10'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        {opt.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                          selected
                            ? 'bg-brand-blue text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {draft.sttEngine === 'whisper_browser' && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {whisperReady
                      ? 'whisper-tiny.en (q8) is cached & ready offline.'
                      : 'Optional: preload model now while online.'}
                  </span>
                  <button
                    type="button"
                    disabled={whisperLoading || whisperReady}
                    onClick={handlePreloadWhisper}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-blue text-white text-[11px] font-extrabold disabled:opacity-50 shrink-0"
                  >
                    {whisperLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Downloading...
                      </>
                    ) : whisperReady ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Ready
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" /> Preload Model
                      </>
                    )}
                  </button>
                </div>

                {whisperStatus && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-brand-blue">{whisperStatus}</p>
                    {whisperProgress !== null && (
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-brand-blue transition-all duration-200"
                          style={{ width: `${Math.min(100, Math.max(0, whisperProgress))}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {whisperError && (
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    {whisperError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Text-to-Speech (TTS Engine) */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
              <Volume2 className="w-4 h-4 text-brand-green" />
              Text-to-Speech (TTS Engine)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TTS_OPTIONS.map((opt) => {
                const selected = draft.ttsEngine === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, ttsEngine: opt.id })}
                    className={`p-3 rounded-2xl border-2 text-left transition ${
                      selected
                        ? 'border-brand-green bg-brand-green/10'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      {opt.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Local Neural Speech Server URL */}
          {needsLocalServerUrl && (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                <Server className="w-4 h-4 text-brand-purple" />
                Local Speech Server URL
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                Endpoint for optional <code className="px-1 rounded bg-slate-100 dark:bg-slate-800">services/speech-engine/</code> (Kokoro TTS + Acoustic Phoneme GOP scoring).
              </p>
              <input
                type="url"
                value={draft.localSpeechUrl}
                onChange={(e) => setDraft({ ...draft, localSpeechUrl: e.target.value })}
                placeholder="http://127.0.0.1:8100"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>
          )}

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">
              <Globe className="w-4 h-4 text-brand-purple" />
              Tutor Accent & Style
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['US English', 'UK English'] as const).map((accent) => (
                <button
                  key={accent}
                  type="button"
                  onClick={() => setDraft({ ...draft, tutorAccent: accent })}
                  className={`py-2.5 px-4 rounded-xl font-bold text-sm border-2 transition ${
                    draft.tutorAccent === accent
                      ? 'border-brand-blue bg-brand-blue/10 text-brand-blue'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {accent === 'US English' ? '🇺🇸 US English' : '🇬🇧 UK English'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              <Volume2 className="w-4 h-4 text-brand-green" />
              Browser TTS Voice
            </label>
            <select
              value={draft.ttsVoice}
              onChange={(e) => setDraft({ ...draft, ttsVoice: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <option value="">Auto (Match Tutor Accent)</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">
                <Gauge className="w-4 h-4 text-brand-orange" />
                Speech Rate
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[0.8, 1.0, 1.2].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setDraft({ ...draft, speechRate: rate })}
                    className={`py-2 rounded-xl font-bold text-xs border-2 transition ${
                      draft.speechRate === rate
                        ? 'border-brand-green bg-brand-green/10 text-brand-green'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {rate.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">
                <Target className="w-4 h-4 text-brand-gold" />
                Daily XP Goal
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[30, 50, 100].map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setDraft({ ...draft, dailyXpGoal: goal })}
                    className={`py-2 rounded-xl font-bold text-xs border-2 transition ${
                      draft.dailyXpGoal === goal
                        ? 'border-brand-gold bg-brand-gold/10 text-amber-600 dark:text-brand-gold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggles: Unlimited Hearts & SFX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, unlimitedHearts: !draft.unlimitedHearts })}
              className={`flex items-center justify-between p-3 rounded-2xl border-2 text-left transition ${
                draft.unlimitedHearts
                  ? 'border-rose-500 bg-rose-500/10'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                <div>
                  <p className="text-xs font-extrabold">Unlimited Hearts</p>
                  <p className="text-[10px] text-slate-500">Zero-stress practice</p>
                </div>
              </div>
              <span className="text-xs font-black">{draft.unlimitedHearts ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDraft({ ...draft, soundEffects: !draft.soundEffects })}
              className={`flex items-center justify-between p-3 rounded-2xl border-2 text-left transition ${
                draft.soundEffects
                  ? 'border-brand-green bg-brand-green/10'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-brand-green" />
                <div>
                  <p className="text-xs font-extrabold">Sound Effects</p>
                  <p className="text-[10px] text-slate-500">Chimes & fanfare</p>
                </div>
              </div>
              <span className="text-xs font-black">{draft.soundEffects ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl font-bold text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-sm bg-brand-green text-white border-b-4 border-brand-greenDark active:border-b-0 active:translate-y-1 transition"
          >
            {savedToast ? (
              <>
                <Check className="w-4 h-4" /> Saved!
              </>
            ) : (
              'Save Settings'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
