'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Mic,
  Trophy,
  Lock,
  Star,
  Sparkles,
  Loader2,
  Check,
  Crown,
  Search,
  BookText,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '@/components/AppContext';
import { buildApiHeaders } from '@/lib/settings';
import PlacementModal from '@/components/PlacementModal';
import UnitGuidebookModal from '@/components/UnitGuidebookModal';
import { UNIT_GUIDEBOOKS, UnitGuidebook } from '@/db/seed-curriculum';

interface StageItem {
  id: number;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  cefrPlus?: string;
  crowns?: number;
  stageNumber: number;
  title: string;
  grammarFocus: string;
  vocabTheme: string;
  stageType: 'lesson' | 'speaking_drill' | 'boss_roleplay';
  status: 'locked' | 'unlocked' | 'completed';
  stars: number;
  legendary: boolean;
}

const UNIT_THEMES: Record<
  number,
  { bg: string; border: string; badge: string; node: string; nodeBorder: string; pill: string }
> = {
  1: {
    bg: 'from-emerald-500 to-green-600',
    border: 'border-emerald-700',
    badge: 'bg-emerald-950/30 text-emerald-50',
    node: 'bg-brand-green',
    nodeBorder: 'border-brand-greenDark',
    pill: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  },
  2: {
    bg: 'from-sky-500 to-blue-600',
    border: 'border-blue-700',
    badge: 'bg-blue-950/30 text-sky-50',
    node: 'bg-brand-blue',
    nodeBorder: 'border-brand-blueDark',
    pill: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
  },
  3: {
    bg: 'from-violet-500 to-purple-600',
    border: 'border-purple-700',
    badge: 'bg-purple-950/30 text-purple-50',
    node: 'bg-brand-purple',
    nodeBorder: 'border-brand-purpleDark',
    pill: 'bg-violet-500/15 text-violet-500 border-violet-500/30',
  },
  4: {
    bg: 'from-amber-500 to-orange-600',
    border: 'border-orange-700',
    badge: 'bg-orange-950/30 text-amber-50',
    node: 'bg-brand-orange',
    nodeBorder: 'border-orange-700',
    pill: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  },
  5: {
    bg: 'from-rose-500 to-pink-600',
    border: 'border-rose-700',
    badge: 'bg-rose-950/30 text-rose-50',
    node: 'bg-rose-500',
    nodeBorder: 'border-rose-700',
    pill: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
  },
  6: {
    bg: 'from-indigo-500 to-cyan-600',
    border: 'border-indigo-700',
    badge: 'bg-indigo-950/30 text-indigo-50',
    node: 'bg-indigo-500',
    nodeBorder: 'border-indigo-700',
    pill: 'bg-indigo-500/15 text-indigo-500 border-indigo-500/30',
  },
};

export default function LearningPathPage() {
  const { stats, settings, activeProfileId, refreshStats } = useApp();
  const [stages, setStages] = useState<StageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeUnitTab, setActiveUnitTab] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [placementUnit, setPlacementUnit] = useState<{
    unitNumber: number;
    unitTitle: string;
    cefrLevel: string;
  } | null>(null);
  const [activeGuidebook, setActiveGuidebook] = useState<UnitGuidebook | null>(null);

  const loadStages = useCallback(async () => {
    try {
      const res = await fetch('/api/stages', { cache: 'no-store', headers: buildApiHeaders(settings, activeProfileId) });
      const data = await res.json();
      const loaded = (data.stages || []) as StageItem[];
      setStages(loaded);
      // Auto-select unit of current unlocked stage
      const current = loaded.find((s) => s.status === 'unlocked');
      if (current) {
        setActiveUnitTab(current.unitNumber);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [settings, activeProfileId]);

  useEffect(() => {
    loadStages();
  }, [loadStages]);

  const units = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const unitNumber = i + 1;
      const unitStages = stages.filter((s) => s.unitNumber === unitNumber);
      const first = unitStages[0];
      return {
        unitNumber,
        unitTitle: first?.unitTitle ?? `Unit ${unitNumber}`,
        cefrLevel: first?.cefrLevel ?? 'A1',
        stages: unitStages,
      };
    });
  }, [stages]);

  const displayedUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return units
        .map((u) => ({
          ...u,
          stages: u.stages.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.grammarFocus.toLowerCase().includes(q) ||
              s.vocabTheme.toLowerCase().includes(q) ||
              String(s.stageNumber) === q
          ),
        }))
        .filter((u) => u.stages.length > 0);
    }
    return units.filter((u) => u.unitNumber === activeUnitTab);
  }, [units, activeUnitTab, searchQuery]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-brand-green" />
        <p className="text-sm font-bold">Loading 500 progressive English stages...</p>
      </div>
    );
  }

  const totalCompleted = stages.filter((s) => s.status === 'completed').length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-lg bg-brand-green/15 text-brand-green font-black text-xs">
              500 STAGES • A1–C2
            </span>
            <span className="text-xs font-bold text-slate-500">
              {totalCompleted} / {stages.length} Completed
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Master English Step by Step
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Detected Level: <strong className="text-brand-purple">{stats?.detectedCefr ?? 'A1'}</strong>{' '}
            (IELTS ~{(stats?.estimatedIeltsBand ?? 4.0).toFixed(1)} • TOEFL ~{stats?.estimatedToeflScore ?? 35})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a href={`${process.env.NEXT_PUBLIC_APP_BASE_PATH || ''}/practice/index.html`} className="rounded-2xl px-4 py-2.5 font-bold text-brand-greenDark bg-brand-green/15">Latihan bicara</a>
          <Link
            href="/tests/1"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-brand-purple text-white font-extrabold text-xs sm:text-sm border-b-4 border-brand-purpleDark hover:brightness-105 active:border-b-0 active:translate-y-0.5 transition"
          >
            <GraduationCap className="w-4 h-4" />
            Detect My Level
          </Link>
          <Link
            href={`/stage/${stats?.currentStageId ?? 1}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-brand-green text-white font-extrabold text-xs sm:text-sm border-b-4 border-brand-greenDark hover:brightness-105 active:border-b-0 active:translate-y-0.5 transition"
          >
            Resume Stage {stats?.currentStageId ?? 1}
          </Link>
        </div>
      </div>

      {/* Unit Selector Tabs + Search Bar */}
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {units.map((u) => {
            const theme = UNIT_THEMES[u.unitNumber];
            const done = u.stages.filter((s) => s.status === 'completed').length;
            const active = activeUnitTab === u.unitNumber && !searchQuery;
            return (
              <button
                key={u.unitNumber}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveUnitTab(u.unitNumber);
                }}
                className={`px-3.5 py-2 rounded-2xl border-2 text-left shrink-0 transition ${
                  active
                    ? `${theme.pill} shadow-sm`
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black">{u.cefrLevel}</span>
                  <span className="text-[10px] font-bold opacity-75">
                    {done}/{u.stages.length}
                  </span>
                </div>
                <p className="text-xs font-extrabold truncate max-w-[125px]">
                  {u.unitTitle}
                </p>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any of the 500 stages by topic, grammar, or number (e.g. 'standup', 'inversion', '251')..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
      </div>

      {/* Rendered Unit Path */}
      {displayedUnits.map((unit) => {
        const theme = UNIT_THEMES[unit.unitNumber] || UNIT_THEMES[1];
        const completedCount = unit.stages.filter((s) => s.status === 'completed').length;
        const hasUnlockedOrCompleted = unit.stages.some((s) => s.status !== 'locked');
        const guidebook = UNIT_GUIDEBOOKS.find((g) => g.unitNumber === unit.unitNumber) || null;

        return (
          <section key={unit.unitNumber} className="relative">
            {/* Sticky Unit Header */}
            <div
              className={`sticky top-16 z-20 rounded-3xl bg-gradient-to-r ${theme.bg} border-b-4 ${theme.border} p-4 sm:p-5 text-white shadow-lg mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black ${theme.badge}`}>
                    CEFR {unit.cefrLevel} / {unit.cefrLevel}+
                  </span>
                  <span className="text-xs font-bold opacity-90">
                    Unit {unit.unitNumber} • {completedCount}/{unit.stages.length} Completed
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  Unit {unit.unitNumber}: {unit.unitTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {guidebook && (
                  <button
                    type="button"
                    onClick={() => setActiveGuidebook(guidebook)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-black/20 hover:bg-black/30 text-white font-extrabold text-xs border border-white/25 transition"
                  >
                    <BookText className="w-4 h-4" />
                    Guidebook
                  </button>
                )}

                {unit.unitNumber > 1 && !hasUnlockedOrCompleted && (
                  <button
                    type="button"
                    onClick={() =>
                      setPlacementUnit({
                        unitNumber: unit.unitNumber,
                        unitTitle: unit.unitTitle,
                        cefrLevel: unit.cefrLevel,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-extrabold text-xs border border-white/30 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    Jump via Placement
                  </button>
                )}
              </div>
            </div>

            {/* Winding Zig-Zag Stage Nodes */}
            <div className="flex flex-col items-center space-y-7 py-2">
              {unit.stages.map((stage, idx) => {
                const offsetX = Math.round(Math.sin(idx * 0.85) * 70);
                const isCurrent =
                  stage.status === 'unlocked' &&
                  (stage.id === stats?.currentStageId ||
                    !unit.stages.some((s) => s.status === 'unlocked' && s.id < stage.id));

                const Icon =
                  stage.legendary
                    ? Crown
                    : stage.stageType === 'boss_roleplay'
                    ? Trophy
                    : stage.stageType === 'speaking_drill'
                    ? Mic
                    : BookOpen;

                const nodeBase =
                  stage.legendary
                    ? 'bg-gradient-to-br from-purple-500 to-amber-400 border-purple-700 text-white shadow-lg'
                    : stage.status === 'completed'
                    ? 'bg-brand-gold border-brand-goldDark text-amber-950 shadow-md hover:brightness-105'
                    : stage.status === 'unlocked'
                    ? `${theme.node} ${theme.nodeBorder} text-white shadow-lg hover:brightness-105`
                    : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed';

                const nodeContent = (
                  <div className="relative flex flex-col items-center group">
                    {isCurrent && (
                      <div className="absolute -top-11 z-10 px-3 py-1 rounded-xl bg-white dark:bg-slate-800 text-brand-green font-black text-xs shadow-lg border-2 border-brand-green animate-float-bob whitespace-nowrap">
                        START
                      </div>
                    )}

                    {isCurrent && (
                      <span className="absolute inset-0 w-20 h-20 rounded-full bg-brand-green/40 animate-pulse-ring pointer-events-none" />
                    )}

                    <div
                      className={`relative w-20 h-20 rounded-full border-b-[6px] flex flex-col items-center justify-center transition-transform ${
                        stage.status !== 'locked'
                          ? 'active:translate-y-1 active:border-b-0 cursor-pointer'
                          : ''
                      } ${nodeBase}`}
                    >
                      {stage.status === 'locked' ? (
                        <Lock className="w-7 h-7" />
                      ) : (
                        <>
                          <Icon className="w-7 h-7" />
                          <span className="text-[10px] font-black mt-0.5">
                            {stage.stageNumber}
                          </span>
                        </>
                      )}

                      {stage.status === 'completed' && (
                        <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-brand-green text-white flex items-center justify-center border-2 border-white dark:border-slate-950">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    {stage.status === 'completed' && (
                      <div className="flex items-center gap-0.5 mt-1.5">
                        {[1, 2, 3].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-4 h-4 ${
                              starIdx <= stage.stars
                                ? 'text-brand-gold fill-brand-gold'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-1.5 text-center max-w-[205px]">
                      <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 leading-tight">
                        {stage.title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {stage.grammarFocus}
                      </p>
                    </div>
                  </div>
                );

                return (
                  <div
                    key={stage.id}
                    style={{ transform: `translateX(${offsetX}px)` }}
                    className="transition-transform duration-300"
                  >
                    {stage.status === 'locked' ? (
                      <div>{nodeContent}</div>
                    ) : (
                      <Link href={`/stage/${stage.id}`}>{nodeContent}</Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <PlacementModal
        isOpen={Boolean(placementUnit)}
        targetUnit={placementUnit}
        onClose={() => setPlacementUnit(null)}
        onUnlocked={() => {
          loadStages();
          refreshStats();
        }}
      />

      <UnitGuidebookModal
        guidebook={activeGuidebook}
        onClose={() => setActiveGuidebook(null)}
      />
    </div>
  );
}
