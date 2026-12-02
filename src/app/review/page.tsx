'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { BookMarked, Brain, CheckCircle2, Volume2, RotateCcw } from 'lucide-react';
import Link from 'next/link';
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
        setSessionDoneMsg(`Tersimpan. Kartu ini muncul lagi dalam ${data.nextIntervalDays} hari (+${data.xpEarned} XP).`);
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

  const open = mistakes.filter((m) => !m.mastered);
  const mastered = mistakes.length - open.length;

  return (
    <div className="lp-page !max-w-4xl space-y-7" data-testid="review-page">
      <header className="home-greet !mb-0">
        <p className="eyebrow">Ulangi &amp; ingat</p>
        <h1>
          Setiap salah adalah <em>bahan latihan</em>
        </h1>
        <p data-testid="review-summary">
          {dueCards.length > 0
            ? `${dueCards.length} kartu siap diulang hari ini dari ${totalCards} yang kamu kumpulkan.`
            : totalCards > 0
              ? `Semua ${totalCards} kartumu sudah diulang. Kartu berikutnya muncul sesuai jadwal.`
              : 'Jawaban yang keliru di pelajaran akan muncul di sini untuk dilatih lagi.'}
        </p>
      </header>

      {sessionDoneMsg && (
        <div role="status" className="feedback" data-testid="review-status">
          <p className="font-semibold">{sessionDoneMsg}</p>
        </div>
      )}

      <section className="lesson-card overflow-hidden" aria-labelledby="due-title">
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-4 bg-pulse-mint dark:bg-none dark:bg-slate-800">
          <h2 id="due-title" className="font-extrabold flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-green dark:text-emerald-300" aria-hidden="true" /> Sesi ulang hari ini
          </h2>
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300" data-testid="due-count">
            {dueCards.length} tersisa
          </span>
        </div>

        <div className="p-5 sm:p-7">
          {currentCard ? (
            <div className="space-y-5" key={currentCard.id}>
              <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  {currentCard.category}
                  {currentCard.stageId ? ` · Tahap ${currentCard.stageId}` : ''} · diulang {currentCard.repetitions}×
                </p>
                <p className="lesson-prompt" data-testid="review-prompt">{currentCard.prompt}</p>
              </div>

              {!showAnswer ? (
                <button
                  type="button"
                  data-testid="reveal-answer-btn"
                  onClick={() => setShowAnswer(true)}
                  className="button button-primary w-full"
                >
                  Lihat jawaban
                </button>
              ) : (
                <div className="space-y-5">
                  <div className="feedback" data-testid="review-answer">
                    <div className="flex items-center justify-between gap-3">
                      <p className="!text-lg font-extrabold" lang="en">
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
                        className="w-10 h-10 shrink-0 grid place-items-center rounded-full bg-brand-green text-white"
                        aria-label="Play answer audio"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    {currentCard.explanation && (
                      <p>
                        <b>Kenapa: </b>
                        {currentCard.explanation}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold mb-2">Seberapa mudah kamu mengingatnya?</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { q: 1, label: 'Lupa', note: 'ulang besok', tone: 'border-rose-300 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-900/40' },
                        { q: 3, label: 'Sulit', note: 'segera lagi', tone: 'border-amber-300 hover:bg-amber-50 dark:border-amber-700 dark:hover:bg-amber-900/30' },
                        { q: 4, label: 'Bisa', note: 'jarak normal', tone: 'border-cyan-300 hover:bg-cyan-50 dark:border-cyan-800 dark:hover:bg-cyan-900/30' },
                        { q: 5, label: 'Mudah', note: 'jarak panjang', tone: 'border-emerald-300 hover:bg-emerald-50 dark:border-emerald-700 dark:hover:bg-emerald-900/30' },
                      ].map((r) => (
                        <button
                          key={r.q}
                          type="button"
                          data-testid={`rate-${r.q}-btn`}
                          onClick={() => rateCard(r.q)}
                          className={`py-2.5 rounded-2xl border-2 font-extrabold text-sm ${r.tone}`}
                        >
                          {r.label}
                          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{r.note}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center space-y-2" data-testid="review-empty">
              <CheckCircle2 className="w-10 h-10 mx-auto text-brand-emerald" aria-hidden="true" />
              <p className="font-bold">Tidak ada yang perlu diulang sekarang.</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Selesaikan pelajaran untuk menambah kartu latihan.
              </p>
              <Link href="/" className="button button-ghost mt-2">
                Kembali belajar
              </Link>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="mistakes-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="mistakes-title" className="text-xl font-extrabold tracking-tight flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-brand-coral" aria-hidden="true" /> Catatan perbaikan
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400" data-testid="mistake-counts">
            {open.length} perlu dilatih · {mastered} sudah paham
          </p>
        </div>
        {mistakes.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada catatan. Jawaban yang keliru akan tersimpan otomatis.</p>
        ) : (
          <div className="grid gap-3">
            {mistakes.map((m) => (
              <article
                key={m.id}
                className={`lesson-card p-4 sm:p-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start ${m.mastered ? 'opacity-70' : ''}`}
              >
                <div className="min-w-0 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {m.source} · {m.category}
                  </p>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.95rem]">
                    <dt className="text-slate-500 dark:text-slate-400">Jawabanmu</dt>
                    <dd lang="en" className="font-semibold text-rose-700 dark:text-rose-300">{m.originalText}</dd>
                    <dt className="text-slate-500 dark:text-slate-400">Yang tepat</dt>
                    <dd lang="en" className="font-extrabold text-brand-green dark:text-emerald-300">{m.expectedOrCorrected}</dd>
                  </dl>
                  {m.explanation && <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{m.explanation}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => playPhraseAudio(m.expectedOrCorrected, { rate: settings.speechRate, accent: settings.tutorAccent })}
                    className="icon-button border border-slate-200 dark:border-slate-700"
                    aria-label={`Dengarkan: ${m.expectedOrCorrected}`}
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={m.mastered}
                    onClick={() => toggleMastered(m.id, !m.mastered)}
                    className="quiet-button"
                  >
                    {m.mastered ? <CheckCircle2 className="w-4 h-4 text-brand-emerald" aria-hidden="true" /> : <RotateCcw className="w-4 h-4" aria-hidden="true" />}
                    {m.mastered ? 'Sudah paham' : 'Tandai paham'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
