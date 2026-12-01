'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Download, Upload, UserPlus, Trophy, Crown, Brain, CheckCircle2 } from 'lucide-react';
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
  const { settings, profiles, activeProfileId, switchProfile, refreshProfiles, refreshStats } = useApp();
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

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-indigo-500">
            Multi-Profile Local Storage • JSON Backup
          </span>
          <h1 className="text-2xl font-black mt-0.5">
            {data?.profile?.avatar} {data?.profile?.name || 'Learner'} — Progress &amp; Achievements
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-blue text-white text-xs font-black"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-black cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import JSON
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      {/* Profile Switcher + Create New Profile */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">Learner Profiles</h2>
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => switchProfile(p.id)}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold transition ${
                p.id === activeProfileId
                  ? 'border-brand-green bg-brand-green/10 text-brand-green'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {p.avatar} {p.name} • {p.xp} XP
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateProfile} className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={newAvatar}
            onChange={(e) => setNewAvatar(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm"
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
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New profile name..."
            className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-green text-white text-xs font-black"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Profile
          </button>
        </form>
      </div>

      {/* Summary Metrics */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-500">Stages Completed</p>
            <p className="text-2xl font-black mt-1">
              {data.totalCompleted} / {data.totalStages}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-500 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-500" /> Total Crowns
            </p>
            <p className="text-2xl font-black mt-1">{data.totalCrowns}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-500 flex items-center gap-1">
              <Brain className="w-3.5 h-3.5 text-brand-purple" /> SM-2 Cards Due
            </p>
            <p className="text-2xl font-black mt-1">
              {data.srsStats.dueCount} / {data.srsStats.totalCards}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-500 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-emerald-500" /> Achievements
            </p>
            <p className="text-2xl font-black mt-1">
              {unlockedCount} / {data.achievements.length}
            </p>
          </div>
        </div>
      )}

      {/* 34 Achievements Grid */}
      {data && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-lg font-black">
            Achievements ({unlockedCount} / {data.achievements.length} Unlocked)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                  ach.unlocked
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 opacity-65'
                }`}
              >
                <span className="text-2xl">{ach.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black flex items-center gap-1">
                    {ach.title}
                    {ach.unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{ach.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
