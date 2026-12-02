'use client';

import React, { useState } from 'react';
import { Volume2, CheckCircle2, XCircle, AudioWaveform, Shuffle, Sparkles, Key } from 'lucide-react';
import { PHONEME_MODULES, getAllMinimalPairs } from '@/lib/phonemes';
import { playPhraseAudio } from '@/lib/audio-player';
import { buildApiHeaders } from '@/lib/settings';
import { useApp } from '@/components/AppContext';

export default function PhonemesPage() {
  const { settings, activeProfileId, refreshStats, hasAiKey, openSettings } = useApp();
  const [selectedModId, setSelectedModId] = useState(PHONEME_MODULES[0].id);
  const allPairs = getAllMinimalPairs();

  // Deterministic Minimal-Pair Discrimination Drill
  const [drillActive, setDrillActive] = useState(false);
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillTargetIsA, setDrillTargetIsA] = useState(true);
  const [drillChoice, setDrillChoice] = useState<'a' | 'b' | null>(null);
  const [drillScore, setDrillScore] = useState(0);
  const [drillDone, setDrillDone] = useState(false);

  const activeMod = PHONEME_MODULES.find((m) => m.id === selectedModId) || PHONEME_MODULES[0];
  const drillPool = activeMod.minimalPairs;
  const currentPair = drillPool[drillIdx % drillPool.length];

  const speak = (text: string) => {
    playPhraseAudio(text, {
      rate: settings.speechRate,
      voiceName: settings.ttsVoice,
      accent: settings.tutorAccent,
    });
  };

  const startDrill = () => {
    setDrillActive(true);
    setDrillIdx(0);
    setDrillScore(0);
    setDrillChoice(null);
    setDrillDone(false);
    const pickA = (Date.now() % 2) === 0;
    setDrillTargetIsA(pickA);
    speak(pickA ? drillPool[0].a : drillPool[0].b);
  };

  const submitChoice = (choice: 'a' | 'b') => {
    if (drillChoice) return;
    setDrillChoice(choice);
    const isCorrect = (choice === 'a') === drillTargetIsA;
    if (isCorrect) setDrillScore((s) => s + 1);
  };

  const nextDrillItem = async () => {
    if (drillIdx + 1 < drillPool.length) {
      const nextIdx = drillIdx + 1;
      const pickA = ((nextIdx + activeMod.id.length) % 2) === 0;
      setDrillIdx(nextIdx);
      setDrillTargetIsA(pickA);
      setDrillChoice(null);
      speak(pickA ? drillPool[nextIdx].a : drillPool[nextIdx].b);
    } else {
      setDrillDone(true);
      try {
        await fetch('/api/phonemes', {
          method: 'POST',
          headers: buildApiHeaders(settings, activeProfileId),
          body: JSON.stringify({
            correctCount: drillScore,
            totalCount: drillPool.length,
          }),
        });
        await refreshStats();
      } catch {
        // ignore offline
      }
    }
  };

  return (
    <div className="lp-page !max-w-5xl space-y-6" data-testid="phonemes-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <header className="home-greet !mb-0">
          <p className="eyebrow">
            Studio pelafalan · {allPairs.length} pasangan bunyi dalam {PHONEME_MODULES.length} kelompok
          </p>
          <h1>
            Latih telinga untuk <em>bunyi yang mirip</em>
          </h1>
        </header>
        <button
          type="button"
          onClick={startDrill}
          data-testid="start-drill-btn"
          className="button button-primary"
        >
          <Shuffle className="w-4 h-4" /> Start Listening Drill ({activeMod.symbol})
        </button>
      </div>

      {/* Module selector */}
      <div className="flex flex-wrap gap-2">
        {PHONEME_MODULES.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => {
              setSelectedModId(mod.id);
              setDrillActive(false);
            }}
            aria-pressed={selectedModId === mod.id}
            className={`px-3.5 py-2 rounded-full text-sm font-bold border-2 ${
              selectedModId === mod.id
                ? 'border-brand-green bg-brand-mint text-brand-ink dark:bg-slate-800 dark:text-emerald-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-brand-emerald'
            }`}
          >
            {mod.symbol} • {mod.name}
          </button>
        ))}
      </div>

      {/* Interactive Deterministic Listening Drill */}
      {drillActive && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-cyan-500/40 p-6 space-y-4">
          {!drillDone ? (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>
                  Minimal-Pair Discrimination • Question {drillIdx + 1} of {drillPool.length}
                </span>
                <span>Score: {drillScore}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => speak(drillTargetIsA ? currentPair.a : currentPair.b)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-brand-blue text-white font-black text-sm"
                >
                  <Volume2 className="w-4 h-4" /> Replay Sound
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  Which word did you hear?
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(['a', 'b'] as const).map((side) => {
                  const word = side === 'a' ? currentPair.a : currentPair.b;
                  const ipa = side === 'a' ? currentPair.ipaA : currentPair.ipaB;
                  const isSelected = drillChoice === side;
                  const isCorrectSide = (side === 'a') === drillTargetIsA;
                  return (
                    <button
                      key={side}
                      type="button"
                      data-testid={`drill-choice-${side}`}
                      disabled={Boolean(drillChoice)}
                      onClick={() => submitChoice(side)}
                      className={`p-4 rounded-2xl border-2 text-left transition ${
                        drillChoice
                          ? isCorrectSide
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : isSelected
                              ? 'border-rose-500 bg-rose-500/10'
                              : 'border-slate-200 dark:border-slate-800 opacity-60'
                          : 'border-slate-200 dark:border-slate-700 hover:border-cyan-500'
                      }`}
                    >
                      <p className="text-lg font-black">{word}</p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{ipa}</p>
                    </button>
                  );
                })}
              </div>

              {drillChoice && (
                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black">
                    {(drillChoice === 'a') === drillTargetIsA ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Correct!
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-rose-500" /> Target was &ldquo;
                        {drillTargetIsA ? currentPair.a : currentPair.b}&rdquo;
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={nextDrillItem}
                    className="px-5 py-2.5 rounded-xl bg-brand-green text-white font-black text-xs"
                  >
                    {drillIdx + 1 < drillPool.length ? 'Next Pair' : 'Finish Drill'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center space-y-3 py-3">
              <h3 className="text-xl font-black">
                Drill Complete: {drillScore} / {drillPool.length}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                XP and Ear Trainer quest progress updated locally.
              </p>
              <button
                type="button"
                onClick={startDrill}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 text-white font-black text-xs"
              >
                Practice Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active Module Guide & Minimal Pairs */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-black flex items-center gap-2">
              <AudioWaveform className="w-5 h-5 text-cyan-500" />
              {activeMod.symbol} — {activeMod.name}
            </h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Difficulty: {activeMod.difficulty}</p>
          </div>
          {!hasAiKey && (
            <button
              type="button"
              onClick={openSettings}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Optional AI Acoustic Analysis <Key className="w-3 h-3" /> Needs API key
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20">
            <p className="text-xs font-black uppercase text-cyan-600 dark:text-cyan-400 mb-1">Mouth Position Guide</p>
            <p className="text-slate-700 dark:text-slate-200 font-medium">{activeMod.mouthGuide}</p>
          </div>
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <p className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 mb-1">Common Mistake</p>
            <p className="text-slate-700 dark:text-slate-200 font-medium">{activeMod.commonMistake}</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Minimal Pairs ({activeMod.minimalPairs.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeMod.minimalPairs.map((pair) => (
              <div
                key={`${pair.a}-${pair.b}`}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => speak(pair.a)}
                    className="flex-1 flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500"
                  >
                    <span className="font-black text-sm">{pair.a}</span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{pair.ipaA}</span>
                  </button>
                  <span className="text-xs font-black text-slate-400">vs</span>
                  <button
                    type="button"
                    onClick={() => speak(pair.b)}
                    className="flex-1 flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500"
                  >
                    <span className="font-black text-sm">{pair.b}</span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{pair.ipaB}</span>
                  </button>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                  <p>• {pair.exampleA}</p>
                  <p>• {pair.exampleB}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
