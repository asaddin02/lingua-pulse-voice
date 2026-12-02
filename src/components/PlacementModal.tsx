'use client';

import React, { useEffect, useState } from 'react';
import { X, Trophy, CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import { PlacementQuestion } from '@/lib/types';
import { PlacementSessionState } from '@/lib/placement';
import { buildApiHeaders } from '@/lib/settings';
import { useApp } from './AppContext';

interface PlacementModalProps {
  isOpen: boolean;
  targetUnit?: { unitNumber: number; unitTitle: string; cefrLevel?: string } | null;
  targetUnitNumber?: number | null;
  targetUnitTitle?: string;
  onClose: () => void;
  onUnlocked: () => void;
}

export default function PlacementModal({
  isOpen,
  targetUnit,
  targetUnitNumber: propUnitNumber,
  targetUnitTitle: propUnitTitle,
  onClose,
  onUnlocked,
}: PlacementModalProps) {
  const targetUnitNumber = targetUnit?.unitNumber ?? propUnitNumber ?? null;
  const targetUnitTitle = targetUnit?.unitTitle ?? propUnitTitle ?? '';
  const { settings, activeProfileId } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<PlacementSessionState | null>(null);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    explanation: string;
    correctAnswer: string;
  } | null>(null);
  const [finalResult, setFinalResult] = useState<{
    detectedCefr: string;
    recommendedUnit: number;
    unlockStageId: number;
    accuracy: number;
    correctCount: number;
    totalCount: number;
  } | null>(null);
  const [unlockMsg, setUnlockMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !targetUnitNumber) return;
    setLoading(true);
    setError(null);
    setFinalResult(null);
    setUnlockMsg(null);
    setSelected(null);
    setLastFeedback(null);

    fetch('/api/placement', {
      method: 'POST',
      headers: buildApiHeaders(settings, activeProfileId),
      body: JSON.stringify({ action: 'start', targetUnitNumber }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setSessionState(data.state);
        setQuestion(data.question);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to start placement'))
      .finally(() => setLoading(false));
  }, [isOpen, targetUnitNumber, settings, activeProfileId]);

  if (!isOpen || !targetUnitNumber) return null;
  const onKey = (e: React.KeyboardEvent) => e.key === 'Escape' && onClose();

  const handleSubmitAnswer = async () => {
    if (!sessionState || !question || !selected) return;
    setLoading(true);
    try {
      const res = await fetch('/api/placement', {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({
          action: 'answer',
          state: sessionState,
          questionId: question.id,
          selectedOption: selected,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to check answer');

      setLastFeedback({
        isCorrect: data.isCorrect,
        explanation: data.explanation,
        correctAnswer: data.correctAnswer,
      });
      setSessionState(data.state);

      if (data.finished && data.result) {
        setFinalResult(data.result);
        setQuestion(null);
      } else {
        setTimeout(() => {
          setQuestion(data.question);
          setSelected(null);
          setLastFeedback(null);
        }, 900);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyUnlock = async () => {
    if (!finalResult) return;
    setLoading(true);
    try {
      const res = await fetch('/api/placement', {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({
          action: 'unlock',
          targetUnitNumber: finalResult.recommendedUnit,
          unlockStageId: finalResult.unlockStageId,
          detectedCefr: finalResult.detectedCefr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unlock failed');
      setUnlockMsg(data.message);
      onUnlocked();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unlock failed');
    } finally {
      setLoading(false);
    }
  };

  const answeredCount = sessionState?.answers.length ?? 0;
  const maxQ = sessionState?.maxQuestions ?? 12;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06241cb3] backdrop-blur-sm p-4"
      data-testid="placement-modal"
      onKeyDown={onKey}
      onClick={(e) => e.target === e.currentTarget && !sessionState && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Cek level" tabIndex={-1} ref={(el) => { if (el && !el.contains(document.activeElement)) el.focus(); }} className="outline-none w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Offline Adaptive Staircase • 66-Item CEFR Bank
            </span>
            <h2 className="text-lg font-black">Test Out: Unit {targetUnitNumber} ({targetUnitTitle})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close placement modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 text-sm font-bold">{error}</div>
          )}

          {loading && !question && !finalResult && (
            <div className="py-12 flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-brand-blue" />
              <p className="text-sm font-bold">Loading adaptive placement bank...</p>
            </div>
          )}

          {question && !finalResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>
                  Question {answeredCount + 1} of {maxQ}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-brand-purple/15 text-brand-purple font-black">
                  Target Band: {question.cefrLevel} • {question.skill}
                </span>
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-brand-green transition-all"
                  style={{ width: `${Math.round((answeredCount / maxQ) * 100)}%` }}
                />
              </div>

              <p className="text-base font-extrabold">{question.question}</p>

              <div className="space-y-2">
                {question.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(lastFeedback)}
                    onClick={() => setSelected(opt)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-sm font-bold transition ${
                      selected === opt
                        ? 'border-brand-blue bg-brand-blue/10 text-brand-blue'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {lastFeedback && (
                <div
                  className={`p-3 rounded-2xl text-xs font-bold flex items-start gap-2 ${
                    lastFeedback.isCorrect
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {lastFeedback.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p>{lastFeedback.isCorrect ? 'Correct!' : `Answer: ${lastFeedback.correctAnswer}`}</p>
                    <p className="opacity-85 mt-0.5">{lastFeedback.explanation}</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!selected || loading || Boolean(lastFeedback)}
                  onClick={handleSubmitAnswer}
                  className="px-5 py-2.5 rounded-xl bg-brand-green text-white font-extrabold text-sm disabled:opacity-50"
                >
                  Check Answer
                </button>
              </div>
            </div>
          )}

          {finalResult && (
            <div className="space-y-4 text-center py-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-purple/15 text-brand-purple flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black">Estimated Level: {finalResult.detectedCefr}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 font-semibold">
                You answered {finalResult.correctCount}/{finalResult.totalCount} ({finalResult.accuracy}%)
                across the adaptive staircase. Recommended entry: Unit {finalResult.recommendedUnit} (Stage{' '}
                {finalResult.unlockStageId}).
              </p>

              {unlockMsg ? (
                <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                  {unlockMsg}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleApplyUnlock}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-green text-white font-extrabold text-sm"
                >
                  <Sparkles className="w-4 h-4" /> Unlock Stage {finalResult.unlockStageId} ({finalResult.detectedCefr})
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
