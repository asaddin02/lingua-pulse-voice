'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { BookMarked, Brain, CheckCircle2, Volume2, RotateCcw } from 'lucide-react';
import { buildApiHeaders } from '@/lib/settings';
import { playPhraseAudio } from '@/lib/audio-player';
import { useApp } from '@/components/AppContext';

interface SrsCardItem {
  id: number;
  itemKey: string;
  stageId: number | null;
  category: string;
  prompt: string;
  expectedAnswer: string;
  explanation: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  nextReviewAt: string;
}

interface MistakeItem {
  id: number;
  source: string;
  category: string;
  originalText: string;
  expectedOrCorrected: string;
  explanation: string;
  mastered: boolean;
}

export default function ReviewPage() {
  const { settings, activeProfileId, refreshStats } = useApp();
  const [dueCards, setDueCards] = useState<SrsCardItem[]>([]);
  const [totalCards, setTotalCards] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionDoneMsg, setSessionDoneMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const headers = buildApiHeaders(settings, activeProfileId);
      const [revRes, misRes] = await Promise.all([
        fetch('/api/review', { cache: 'no-store', headers }),
        fetch('/api/mistakes', { cache: 'no-store', headers }),
      ]);
      if (revRes.ok) {
        const revData = await revRes.json();
        setDueCards(revData.dueCards || []);
        setTotalCards(revData.totalCards || 0);
      }
      if (misRes.ok) {
        const misData = await misRes.json();
        setMistakes(misData.mistakes || []);
      }
    } catch {
      // ignore offline
    }
  }, [settings, activeProfileId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentCard = dueCards[0] ?? null;

  const rateCard = async (quality: number) => {
    if (!currentCard) return;
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({ cardId: currentCard.id, quality }),
      });
      if (res.ok) {
        const data = await res.json();
        setSessionDoneMsg(`Scheduled next review in ${data.nextIntervalDays} day(s) (+${data.xpEarned} XP).`);
        setShowAnswer(false);
        await loadData();
        await refreshStats();
      }
    } catch {
      // ignore
    }
  };

  const toggleMastered = async (id: number, mastered: boolean) => {
    await fetch('/api/mistakes', {
      method: 'PATCH',
      headers: buildApiHeaders(settings, activeProfileId),
      body: JSON.stringify({ id, mastered }),
    });
    await loadData();
    await refreshStats();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div>
        <span className="text-xs font-black uppercase tracking-wider text-amber-500">
          SM-2 Spaced Repetition • Offline Ready
        </span>
        <h1 className="text-2xl font-black mt-0.5">Mistake Vault &amp; Due Reviews</h1>
        <p className="text-sm text-slate-500 font-semibold mt-1">
          {dueCards.length} card(s) due now out of {totalCards} tracked SM-2 items.
        </p>
      </div>

      {sessionDoneMsg && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
          {sessionDoneMsg}
        </div>
      )}

      {/* Active SM-2 Review Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-purple" /> SM-2 Due Review Session
          </h2>
          <span className="text-xs font-bold text-slate-500">{dueCards.length} remaining</span>
        </div>

        {currentCard ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
                <span>
                  {currentCard.category} {currentCard.stageId ? `• Stage ${currentCard.stageId}` : ''}
                </span>
                <span>
                  Reps: {currentCard.repetitions} • Ease: {currentCard.easeFactor.toFixed(2)}
                </span>
              </div>
              <p className="text-base font-extrabold">{currentCard.prompt}</p>
            </div>

            {!showAnswer ? (
              <button
                type="button"
                onClick={() => setShowAnswer(true)}
                className="w-full py-3 rounded-2xl bg-brand-blue text-white font-black text-sm"
              >
                Reveal Answer
              </button>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-black text-emerald-700 dark:text-emerald-300">
                      {currentCard.expectedAnswer}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        playPhraseAudio(currentCard.expectedAnswer, {
                          rate: settings.speechRate,
                          accent: settings.tutorAccent,
                        })
                      }
                      className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600"
                      aria-label="Play answer audio"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {currentCard.explanation && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">{currentCard.explanation}</p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => rateCard(1)}
                    className="py-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 font-black text-xs"
                  >
                    Again (1d)
                  </button>
                  <button
                    type="button"
                    onClick={() => rateCard(3)}
                    className="py-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black text-xs"
                  >
                    Hard
                  </button>
                  <button
                    type="button"
                    onClick={() => rateCard(4)}
                    className="py-2.5 rounded-xl bg-brand-blue/15 text-brand-blue font-black text-xs"
                  >
                    Good
                  </button>
                  <button
                    type="button"
                    onClick={() => rateCard(5)}
                    className="py-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black text-xs"
                  >
                    Easy
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center space-y-2 text-slate-500">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
            <p className="font-bold text-sm">All caught up! Complete stages to populate your SM-2 queue.</p>
          </div>
        )}
      </div>

      {/* Logged Mistakes List */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="text-base font-black flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-amber-500" /> Logged Mistakes ({mistakes.length})
        </h2>
        {mistakes.length === 0 ? (
          <p className="text-xs text-slate-500 font-semibold">No mistakes logged yet.</p>
        ) : (
          <div className="space-y-2">
            {mistakes.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5 text-xs">
                  <span className="uppercase font-black text-[10px] text-slate-400">
                    {m.source} • {m.category}
                  </span>
                  <p className="text-rose-500 line-through font-semibold">{m.originalText}</p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-black">{m.expectedOrCorrected}</p>
                  <p className="text-slate-500">{m.explanation}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleMastered(m.id, !m.mastered)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 inline-flex items-center gap-1 ${
                    m.mastered
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.mastered ? <CheckCircle2 className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  {m.mastered ? 'Mastered' : 'Mark Mastered'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
