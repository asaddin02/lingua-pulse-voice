'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Clock,
  Award,
  Sparkles,
  ArrowRight,
  Loader2,
  Search,
  History,
} from 'lucide-react';
import { useApp } from '@/components/AppContext';

interface TestItem {
  id: number;
  category: string;
  code: string;
  title: string;
  description: string;
  durationMinutes: number;
  targetSkills: string[];
  scoringScale: string;
}

interface AttemptItem {
  id: number;
  testId: number;
  scoreLabel: string;
  detectedCefr: string;
  numericScore: number;
  createdAt: string;
}

const CATEGORIES = [
  'All',
  'CEFR Plus Placement',
  'IELTS Academic & General',
  'TOEFL iBT',
  'TOEIC Workplace',
  'Cambridge English',
  'PTE, DET & Global',
];

export default function StandardizedTestsPage() {
  const { stats } = useApp();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('/api/tests', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setTests(d.tests || []);
        setAttempts(d.attempts || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = tests.filter((t) => {
    const matchCat = category === 'All' || t.category === category;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-purple" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-purple to-indigo-600 p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/20 text-xs font-black">
            <Sparkles className="w-3.5 h-3.5" /> 36 INTERNATIONAL EXAM SIMULATORS
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            CEFR Plus Level Detector & Exam Hub
          </h1>
          <p className="text-sm opacity-90 max-w-2xl">
            Simulated IELTS, TOEFL iBT, TOEIC, Cambridge (PET/FCE/CAE/CPE), PTE Academic & Duolingo English Tests graded with Multimodal Audio AI.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-black/20 backdrop-blur-sm border border-white/20 shrink-0 text-center min-w-[190px]">
          <p className="text-[11px] font-bold uppercase opacity-80">Your Detected Level</p>
          <p className="text-3xl font-black">{stats?.detectedCefr ?? 'A1'}</p>
          <p className="text-xs opacity-90">
            IELTS ~{(stats?.estimatedIeltsBand ?? 4.0).toFixed(1)} • TOEFL ~{stats?.estimatedToeflScore ?? 35}
          </p>
        </div>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                category === c
                  ? 'border-brand-purple bg-brand-purple/15 text-brand-purple'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 36 exams (e.g. 'IELTS Part 2', 'TOEFL', 'Cambridge C1', 'Prosody')..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
        </div>
      </div>

      {/* Test Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((test) => {
          const lastAttempt = attempts.find((a) => a.testId === test.id);
          return (
            <div
              key={test.id}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 shadow-sm hover:border-brand-purple/50 transition"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-brand-purple/15 text-brand-purple">
                    {test.code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                    <Clock className="w-3.5 h-3.5" /> {test.durationMinutes} min
                  </span>
                </div>

                <h2 className="text-base font-black leading-snug">{test.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {test.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {test.targetSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-400">{test.scoringScale}</span>
                  {lastAttempt && (
                    <span className="font-black text-brand-green flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> {lastAttempt.detectedCefr}
                    </span>
                  )}
                </div>

                <Link
                  href={`/tests/${test.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-brand-purple text-white font-extrabold text-xs border-b-4 border-brand-purpleDark hover:brightness-105 active:border-b-0 active:translate-y-0.5 transition"
                >
                  <GraduationCap className="w-4 h-4" />
                  Enter Exam Room <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Attempts History */}
      {attempts.length > 0 && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="font-black text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-brand-blue" /> Recent Official Score Reports
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {attempts.slice(0, 6).map((a) => {
              const t = tests.find((x) => x.id === a.testId);
              return (
                <div key={a.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-extrabold truncate">{t?.title || `Test #${a.testId}`}</p>
                  <p className="text-sm font-black text-brand-purple mt-1">{a.scoreLabel}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    CEFR {a.detectedCefr} • {new Date(a.createdAt).toLocaleDateString()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
