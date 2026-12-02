'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Download, Upload, UserPlus, Trophy, Crown, Brain, CheckCircle2, Flame, Footprints, GraduationCap, Mic, Zap } from 'lucide-react';

const ACH_ICON: Record<string, React.ElementType> = {
  streak: Flame,
  stages: Footprints,
  exams: GraduationCap,
  skills: Mic,
  xp: Zap,
  mastery: Crown,
};
import { buildApiHeaders } from '@/lib/settings';
import { useApp } from '@/components/AppContext';

interface AchievementView {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  unlocked: boolean;
}

interface ProfileAnalytics {
  profile: { id: number; name: string; avatar: string; timezone: string };
  unitProgress: Array<{
    unitNumber: number;
    unitTitle: string;
    cefrLevel: string;
    total: number;
    completed: number;
    legendary: number;
    crowns: number;
  }>;
  srsStats: { totalCards: number; dueCount: number };
  achievements: AchievementView[];
  totalCompleted: number;
  totalCrowns: number;
  totalStages: number;
}

export default function ProfilePage() {
  const { stats, settings, profiles, activeProfileId, switchProfile, refreshProfiles, refreshStats } = useApp();
  const [data, setData] = useState<ProfileAnalytics | null>(null);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('🦊');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const res = await fetch('/api/profile', {
      cache: 'no-store',
      headers: buildApiHeaders(settings, activeProfileId),
    });
    if (res.ok) {
      setData(await res.json());
    }
  }, [settings, activeProfileId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: buildApiHeaders(settings, activeProfileId),
      body: JSON.stringify({
        name: newName.trim(),
        avatar: newAvatar,
        timezone: settings.timezone || 'UTC',
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setNewName('');
      await refreshProfiles();
      if (json.profile?.id) {
        await switchProfile(json.profile.id);
      }
      setStatusMsg(`Created and switched to profile "${json.profile?.name}".`);
    }
  };

  const handleExport = async () => {
    const res = await fetch('/api/profile/export', {
      headers: buildApiHeaders(settings, activeProfileId),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lingua-pulse-profile-${activeProfileId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported progress JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/profile/import', {
        method: 'POST',
        headers: buildApiHeaders(settings, activeProfileId),
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Import failed');
      setStatusMsg(`Imported ${json.importedStages} stages & ${json.importedSrsCards} SRS cards.`);
      await refreshProfiles();
      await refreshStats();
      await loadProfile();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Invalid JSON file');
    }
  };

  const unlockedCount = data?.achievements.filter((a) => a.unlocked).length ?? 0;

  const pct = data && data.totalStages ? Math.round((data.totalCompleted / data.totalStages) * 100) : 0;

  return (
    <div className="lp-page !max-w-5xl space-y-7" data-testid="profile-page">
      <section className="rounded-3xl bg-pulse text-brand-ink p-6 sm:p-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end" style={{ color: '#04342A' }}>
        <div className="flex items-center gap-4 min-w-0">
          <span className="w-16 h-16 shrink-0 grid place-items-center rounded-full bg-white/50 text-3xl font-extrabold" aria-hidden="true">
            {data?.profile?.avatar || (data?.profile?.name || 'L').slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold opacity-80">Progres belajar</p>
            <h1 className="text-3xl font-extrabold tracking-tight truncate" data-testid="profile-name">
              {data?.profile?.name || 'Learner'}
            </h1>
            <p className="font-semibold mt-0.5">
              Level {stats?.detectedCefr ?? '–'} · {stats?.xp ?? 0} XP · {stats?.streakDays ?? 0} hari beruntun
            </p>
          </div>
        </div>
        <div className="md:w-72">
          <div className="flex justify-between text-sm font-bold">
            <span>Seluruh kurikulum</span>
            <span data-testid="total-progress">
              {data ? `${data.totalCompleted} / ${data.totalStages}` : '…'}
            </span>
          </div>
          <div className="h-2.5 mt-2 rounded-full bg-black/15 overflow-hidden">
            <div className="h-full rounded-full bg-[#04342A] transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      {statusMsg && (
        <div role="status" className="feedback" data-testid="profile-status">
          <p className="font-semibold">{statusMsg}</p>
        </div>
      )}

      {data && (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="lesson-card p-5 sm:p-6" aria-labelledby="levels-title">
            <h2 id="levels-title" className="text-lg font-extrabold tracking-tight mb-4">Progres per level</h2>
            <div className="grid gap-4">
              {data.unitProgress.map((u) => (
                <div key={u.unitNumber} className="grid grid-cols-[3rem_1fr_auto] items-center gap-x-3" data-testid={`level-row-${u.cefrLevel}`}>
                  <span className="text-lg font-extrabold text-brand-green dark:text-emerald-300">{u.cefrLevel}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{u.unitTitle}</p>
                    <div className="lesson-progress !h-2 mt-1.5">
                      <i style={{ width: `${u.total ? (u.completed / u.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300">
                    {u.completed}/{u.total}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-2 lg:grid-cols-1 gap-3 content-start" aria-label="Ringkasan">
            {[
              { icon: Crown, tone: 'text-amber-600 dark:text-amber-300', label: 'Mahkota', value: String(data.totalCrowns) },
              { icon: Brain, tone: 'text-brand-purple dark:text-violet-300', label: 'Kartu siap diulang', value: `${data.srsStats.dueCount} dari ${data.srsStats.totalCards}` },
              { icon: Trophy, tone: 'text-brand-green dark:text-emerald-300', label: 'Pencapaian', value: `${unlockedCount} dari ${data.achievements.length}` },
              { icon: Flame, tone: 'text-brand-orange', label: 'Rekor beruntun', value: `${stats?.longestStreak ?? 0} hari` },
            ].map(({ icon: Icon, tone, label, value }) => (
              <div key={label} className="lesson-card px-4 py-3.5 flex items-center gap-3">
                <Icon className={`w-6 h-6 shrink-0 ${tone}`} aria-hidden="true" />
                <div>
                  <p className="text-lg font-extrabold leading-tight">{value}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {data && (
        <section aria-labelledby="ach-title" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="ach-title" className="text-xl font-extrabold tracking-tight">Pencapaian</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {unlockedCount} dari {data.achievements.length} terbuka
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
            {data.achievements.map((ach) => {
              const Icon = ACH_ICON[ach.category] || Trophy;
              return (
                <div key={ach.id} className="flex items-center gap-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
                  <span
                    className={`w-11 h-11 shrink-0 grid place-items-center rounded-full ${
                      ach.unlocked
                        ? 'bg-pulse text-brand-ink'
                        : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-bold flex items-center gap-1 ${ach.unlocked ? '' : 'text-slate-600 dark:text-slate-300'}`}>
                      {ach.title}
                      {ach.unlocked && <CheckCircle2 className="w-4 h-4 text-brand-emerald shrink-0" aria-label="terbuka" />}
                    </p>
                    <p className="text-[0.8rem] text-slate-500 dark:text-slate-400 leading-snug">{ach.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="lesson-card p-5 sm:p-6 space-y-5" aria-labelledby="account-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="account-title" className="text-lg font-extrabold tracking-tight">Profil &amp; cadangan</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Progres tersimpan di perangkat ini. Ekspor untuk memindahkannya.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleExport} className="quiet-button" data-testid="export-json-btn">
              <Download className="w-4 h-4" aria-hidden="true" /> Export JSON
            </button>
            <label className="quiet-button cursor-pointer focus-within:ring-2 focus-within:ring-brand-green" data-testid="import-json-label">
              <Upload className="w-4 h-4" aria-hidden="true" /> Import JSON
              <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih profil">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === activeProfileId}
              onClick={() => switchProfile(p.id)}
              className={`inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full border-2 text-sm font-bold ${
                p.id === activeProfileId
                  ? 'border-brand-green bg-brand-mint text-brand-ink dark:bg-slate-800 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 hover:border-brand-emerald'
              }`}
            >
              <span className="w-8 h-8 grid place-items-center rounded-full bg-pulse-sun text-base" aria-hidden="true">{p.avatar}</span>
              {p.name}
              <span className="font-medium text-slate-500 dark:text-slate-400">{p.xp} XP</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateProfile} className="flex flex-wrap items-center gap-2">
          <select
            value={newAvatar}
            onChange={(e) => setNewAvatar(e.target.value)}
            className="lesson-input !w-auto !min-h-[46px] !py-1"
            aria-label="Choose avatar"
          >
            {['🌱', '🦊', '🦉', '🚀', '🎓', '🌟'].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Nama profil baru"
            data-testid="new-profile-name-input"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New profile name..."
            className="lesson-input !min-h-[46px] flex-1 !w-auto min-w-[180px]"
          />
          <button type="submit" className="button button-primary" data-testid="add-profile-btn">
            <UserPlus className="w-4 h-4" aria-hidden="true" /> Add Profile
          </button>
        </form>
      </section>
    </div>
  );
}
