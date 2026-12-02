'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Key,
  AlertTriangle,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { ExamScoreReport, ExamTask } from '@/lib/types';
import { buildApiHeaders } from '@/lib/settings';
import { playPhraseAudio } from '@/lib/audio-player';
import { useApp } from '@/components/AppContext';

interface TestDetailResponse {
  test: {
    id: number;
    category: string;
    code: string;
    title: string;
    description: string;
    durationMinutes: number;
    targetSkills: string[];
    scoringScale: string;
  };
  tasks: ExamTask[];
  bankMeta: {
    disclaimer: string;
    simplifiedFormatNote?: string;
    listeningCount: number;
    readingCount: number;
    grammarVocabCount: number;
    speakingCount: number;
    writingCount: number;
    speakingPrompts: Array<{ id: string; partLabel: string; prompt: string; bulletPoints?: string[] }>;
    writingPrompts: Array<{ id: string; partLabel: string; prompt: string; contextText?: string; minWords: number }>;
    sections?: string[];
    activeForm?: string;
    forms?: string[];
    scoreConversionTable?: Array<{ minPct: number; maxPct: number; cefr: string; ielts: string; toefl: string; toeic: string }>;
  } | null;
}

export default function TestRunnerPage() {
  const params = useParams();
  const testId = Number(params.id);
  const { settings, activeProfileId, refreshStats, hasAiKey, openSettings } = useApp();

  const [data, setData] = useState<TestDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState<Record<string, { selectedOption?: string; text?: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<ExamScoreReport | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showPromptBank, setShowPromptBank] = useState(false);
  const [showConversion, setShowConversion] = useState(false);
  const [activeForm, setActiveForm] = useState<string>('A');

  const loadTest = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tests/${testId}?form=${activeForm}`, {
        cache: 'no-store',
        headers: buildApiHeaders(settings, activeProfileId),
      });
      if (res.ok) {
        const json = (await res.json()) as TestDetailResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [testId, activeForm, settings, activeProfileId]);

  useEffect(() => {
    loadTest();
  }, [loadTest]);

  const submitExam = async (gradeOpenWithAi: boolean) => {
    if (!data) return;
    setSubmitting(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/tests/${testId}?form=${activeForm}`, {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify({
          action: gradeOpenWithAi ? 'grade_ai_open' : 'grade',
          gradeOpenWithAi,
          tasks: data.tasks,
          responses,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiError(json.message || json.error || 'Could not grade');
        return;
      }
      setReport(json.report);
      await refreshStats();
    } catch {
      setAiError('Network error while grading.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-brand-purple" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-3">
        <p className="text-rose-500 font-bold">Practice test not found.</p>
        <Link href="/tests" className="text-brand-blue font-bold text-sm">
          Back to 36 Practice Tests
        </Link>
      </div>
    );
  }

  const mcqTasks = data.tasks.filter((t) => t.taskType === 'mcq');
  const openTasks = data.tasks.filter((t) => t.taskType !== 'mcq');

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/tests"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-brand-purple">
              {data.test.category} • {data.test.code}
            </span>
            <h1 className="text-xl font-black">{data.test.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{data.test.scoringScale}</p>
          </div>
        </div>
        {data.bankMeta && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs font-black">
              {(data.bankMeta.forms ?? ['A', 'B', 'C']).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setActiveForm(f);
                    setResponses({});
                    setReport(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                    activeForm === f
                      ? 'bg-brand-purple text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Form {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowPromptBank((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {showPromptBank ? 'Hide' : 'Browse'} Bank ({data.bankMeta.speakingCount} Spk /{' '}
              {data.bankMeta.writingCount} Wrt)
            </button>
            {data.bankMeta.scoreConversionTable && data.bankMeta.scoreConversionTable.length > 0 && (
              <button
                type="button"
                onClick={() => setShowConversion((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {showConversion ? 'Hide' : 'Score'} Table
              </button>
            )}
          </div>
        )}
      </div>

      {/* Honest Disclaimer & Simplified Format Note */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 space-y-1">
        <p className="font-black flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Estimated - not an official score
        </p>
        <p>{data.bankMeta?.disclaimer}</p>
        {data.bankMeta?.simplifiedFormatNote && (
          <p className="font-bold pt-1">{data.bankMeta.simplifiedFormatNote}</p>
        )}
      </div>

      {/* Transparent Raw-Score Conversion Table */}
      {showConversion && data.bankMeta?.scoreConversionTable && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2 overflow-x-auto">
          <h2 className="text-sm font-black uppercase text-brand-purple">
            Transparent Raw-Score Conversion Table (Estimated - not an official score)
          </h2>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-1.5 pr-3">Raw MCQ %</th>
                <th className="py-1.5 pr-3">CEFR+</th>
                <th className="py-1.5 pr-3">Est. IELTS</th>
                <th className="py-1.5 pr-3">Est. TOEFL</th>
                <th className="py-1.5">Est. TOEIC</th>
              </tr>
            </thead>
            <tbody>
              {data.bankMeta.scoreConversionTable.map((row, idx) => (
                <tr key={idx} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-1.5 pr-3 font-bold">{row.minPct}%–{row.maxPct}%</td>
                  <td className="py-1.5 pr-3 font-black text-brand-purple">{row.cefr}</td>
                  <td className="py-1.5 pr-3">{row.ielts}</td>
                  <td className="py-1.5 pr-3">{row.toefl}</td>
                  <td className="py-1.5">{row.toeic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Optional Full Prompt Bank Viewer */}
      {showPromptBank && data.bankMeta && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="text-sm font-black uppercase text-brand-purple">
            Original Speaking Prompts ({data.bankMeta.speakingPrompts.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {data.bankMeta.speakingPrompts.map((p) => (
              <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <p className="font-black text-brand-blue">{p.partLabel}</p>
                <p className="font-semibold mt-0.5">{p.prompt}</p>
              </div>
            ))}
          </div>
          <h2 className="text-sm font-black uppercase text-brand-purple pt-2">
            Original Writing Prompts ({data.bankMeta.writingPrompts.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
            {data.bankMeta.writingPrompts.map((p) => (
              <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <p className="font-black text-emerald-600">{p.partLabel} (min {p.minWords} words)</p>
                <p className="font-semibold mt-0.5">{p.prompt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deterministic MCQ Sections (Listening, Reading, Grammar/Vocab) */}
      <div className="space-y-4">
        <h2 className="text-base font-black">
          Part 1: Deterministic MCQ Sections ({mcqTasks.length} items — Works 100% Offline)
        </h2>
        {mcqTasks.map((task, idx) => (
          <div
            key={task.id}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-brand-blue">
                Q{idx + 1} • {task.partLabel}
              </span>
              {task.section === 'listening' && task.scriptOrPassage && (
                <button
                  type="button"
                  onClick={() =>
                    playPhraseAudio(task.scriptOrPassage!, {
                      rate: settings.speechRate,
                      accent: settings.tutorAccent,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-black"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Listening Audio (TTS)
                </button>
              )}
            </div>

            {task.section === 'reading' && task.scriptOrPassage && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed">
                {task.scriptOrPassage}
              </div>
            )}

            <p className="text-sm font-extrabold">{task.prompt}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(task.options || []).map((opt, optIndex) => (
                <button
                  key={opt}
                  type="button"
                  data-testid={`exam-option-${task.id}-${optIndex}`}
                  onClick={() =>
                    setResponses((prev) => ({
                      ...prev,
                      [task.id]: { ...prev[task.id], selectedOption: opt },
                    }))
                  }
                  className={`text-left px-3.5 py-2.5 rounded-xl border-2 text-xs font-bold transition ${
                    responses[task.id]?.selectedOption === opt
                      ? 'border-brand-purple bg-brand-purple/10 text-brand-purple'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Open-Ended Speaking & Writing Prompts */}
      {openTasks.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-base font-black">
            Part 2: Open Speaking &amp; Writing Practice (Optional AI Rubric Grading)
          </h2>
          {openTasks.map((task) => (
            <div
              key={task.id}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <span className="text-xs font-black uppercase text-brand-purple">{task.partLabel}</span>
              <p className="text-sm font-extrabold">{task.prompt}</p>
              {task.bulletPoints && task.bulletPoints.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                  {task.bulletPoints.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              <textarea
                rows={4}
                value={responses[task.id]?.text || ''}
                onChange={(e) =>
                  setResponses((prev) => ({
                    ...prev,
                    [task.id]: { ...prev[task.id], text: e.target.value },
                  }))
                }
                placeholder={
                  task.taskType === 'speaking'
                    ? 'Draft or transcribe your spoken response here...'
                    : `Write your response (recommended ${task.minWords ?? 120}+ words)...`
                }
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-medium"
              />
            </div>
          ))}
        </div>
      )}

      {aiError && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-between gap-2">
          <span>{aiError}</span>
          {!hasAiKey && (
            <button
              type="button"
              onClick={openSettings}
              className="px-3 py-1 rounded-lg bg-amber-500 text-white font-black text-xs shrink-0"
            >
              Add Key
            </button>
          )}
        </div>
      )}

      {/* Submit Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          data-testid="submit-exam-offline-btn"
          disabled={submitting}
          onClick={() => submitExam(false)}
          className="px-6 py-3 rounded-2xl bg-brand-green text-white font-black text-sm border-b-4 border-brand-greenDark active:border-b-0 active:translate-y-0.5"
        >
          {submitting ? 'Scoring...' : 'Finish & Score MCQ Offline'}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => submitExam(true)}
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-black text-xs"
        >
          <Sparkles className="w-4 h-4" />
          Grade Speaking/Writing with AI Rubric
          {!hasAiKey && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-xs">
              <Key className="w-2.5 h-2.5" /> Needs API key
            </span>
          )}
        </button>
      </div>

      {/* Report Card */}
      {report && (
        <div
          data-testid="exam-report-card"
          className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-brand-purple/40 p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-black uppercase text-brand-purple">Practice Report</span>
              <h2 className="text-xl font-black">{report.score_label}</h2>
            </div>
            <span className="px-3 py-1 rounded-xl bg-brand-green/15 text-brand-green font-black text-sm">
              MCQ: {report.mcq_correct}/{report.mcq_total} ({report.mcq_percentage}%)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{report.disclaimer}</p>
          <p className="text-sm font-bold">{report.overall_summary}</p>

          <div className="space-y-2 pt-2">
            {report.per_task_feedback.map((item) => (
              <div
                key={item.taskId}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-start gap-2"
              >
                {item.isCorrect === true ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : item.isCorrect === false ? (
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                ) : (
                  <Sparkles className="w-4 h-4 text-brand-purple shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-black">{item.partLabel}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{item.critique}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
