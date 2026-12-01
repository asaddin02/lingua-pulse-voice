'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Flame,
  Zap,
  Heart,
  Gem,
  Settings,
  Sun,
  Moon,
  Map,
  Mic,
  BookMarked,
  GraduationCap,
  AudioWaveform,
  ShoppingBag,
  BarChart3,
  Sparkles,
  Key,
} from 'lucide-react';
import { useApp } from './AppContext';

const NAV_ITEMS = [
  { href: '/', label: '500-Stage Path', short: 'Path', icon: Map, color: 'text-brand-green', needsKey: false },
  { href: '/live', label: 'AI Live Tutor', short: 'Live AI', icon: Mic, color: 'text-brand-blue', needsKey: true },
  { href: '/tests', label: '36 Exam Practice', short: 'Tests', icon: GraduationCap, color: 'text-brand-purple', needsKey: false },
  { href: '/phonemes', label: 'Phoneme Lab', short: 'Sounds', icon: AudioWaveform, color: 'text-cyan-500', needsKey: false },
  { href: '/review', label: 'SRS Mistake Vault', short: 'Vault', icon: BookMarked, color: 'text-amber-500', needsKey: false },
  { href: '/quests', label: 'Quests & League', short: 'Quests', icon: ShoppingBag, color: 'text-rose-500', needsKey: false },
  { href: '/profile', label: 'Profile & Backup', short: 'Profile', icon: BarChart3, color: 'text-indigo-500', needsKey: false },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { stats, profiles, activeProfileId, switchProfile, settings, openSettings, toggleTheme, hasAiKey } = useApp();

  const dailyGoal = stats?.dailyXpGoal ?? settings.dailyXpGoal ?? 50;
  const todayXp = stats?.todayXp ?? 0;
  const dailyPct = Math.min(100, Math.round((todayXp / Math.max(1, dailyGoal)) * 100));
  const boostActive = stats?.xpBoostUntil && new Date(stats.xpBoostUntil) > new Date();

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-950 sticky top-0 h-screen p-4 justify-between">
        <div className="space-y-5">
          <Link href="/" className="flex items-center gap-3 px-2 pt-1 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-green to-emerald-500 flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition">
              L
            </div>
            <div>
              <span className="font-black text-xl tracking-tight block leading-none">
                Lingua<span className="text-brand-green">Pulse</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Hybrid Offline-First
              </span>
            </div>
          </Link>

          {profiles.length > 0 && (
            <div className="px-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Active Profile
              </label>
              <select
                aria-label="Switch active learner profile"
                value={activeProfileId}
                onChange={(e) => switchProfile(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-bold"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.avatar} {p.name} ({p.detectedCefr})
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav className="space-y-1.5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/' || pathname.startsWith('/stage/')
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-sm font-extrabold transition ${
                    active
                      ? 'bg-brand-blue/12 text-brand-blue border-2 border-brand-blue/30 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 border-2 border-transparent hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${active ? 'text-brand-blue' : item.color}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.needsKey && !hasAiKey && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-black uppercase">
                      <Key className="w-2.5 h-2.5" /> API Key
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Offline Core Ready • {hasAiKey ? 'AI Add-ons Enabled' : 'AI Add-ons: Needs API key'}
          </div>
          <Link
            href="/tests/1"
            className="block p-3.5 rounded-2xl bg-gradient-to-br from-brand-purple to-indigo-600 text-white shadow-md hover:brightness-105 transition"
          >
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider opacity-90">
              <Sparkles className="w-4 h-4" /> CEFR+ Placement
            </div>
            <p className="font-black text-sm mt-1">Adaptive Level Check</p>
            <p className="text-[11px] opacity-85 mt-0.5">
              Current: {stats?.detectedCefr ?? 'A1'} • Offline MCQ Bank
            </p>
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
            <Link href="/" className="flex lg:hidden items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-brand-green flex items-center justify-center text-white font-black">
                L
              </div>
              <span className="font-black text-base tracking-tight">
                Lingua<span className="text-brand-green">Pulse</span>
              </span>
            </Link>

            <div className="hidden lg:flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200">
                CEFR {stats?.detectedCefr ?? 'A1'}
              </span>
              {!hasAiKey && (
                <button
                  type="button"
                  onClick={openSettings}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold hover:bg-amber-500/25 transition"
                >
                  <Key className="w-3 h-3" /> Optional AI: Needs API key
                </button>
              )}
              {boostActive && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-500 font-black text-xs animate-pulse">
                  2x XP ACTIVE
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <div
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-500/10 text-brand-orange font-extrabold text-xs"
                title={`Streak: ${stats?.streakDays ?? 0} days (${stats?.streakFreezes ?? 0} freezes)`}
              >
                <Flame className="w-4 h-4 fill-brand-orange" />
                <span>{stats?.streakDays ?? 0}</span>
              </div>

              <Link
                href="/quests"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500/10 text-brand-blue font-extrabold text-xs hover:bg-sky-500/20 transition"
                title="Gems (Spend in Shop)"
              >
                <Gem className="w-4 h-4 fill-brand-blue/30" />
                <span>{stats?.gems ?? 150}</span>
              </Link>

              <Link
                href="/quests"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-500 font-extrabold text-xs hover:bg-rose-500/20 transition"
                title={
                  stats?.nextHeartRegenMinutes
                    ? `Next heart regenerates in ~${stats.nextHeartRegenMinutes}m`
                    : 'Hearts full'
                }
              >
                <Heart className="w-4 h-4 fill-rose-500" />
                <span>{settings.unlimitedHearts ? '∞' : `${stats?.hearts ?? 5}`}</span>
              </Link>

              <div
                className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-brand-gold font-extrabold text-xs"
                title="Total XP"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{stats?.xp ?? 0}</span>
              </div>

              <div
                className="hidden xl:flex flex-col w-24 gap-1"
                title={`Daily Goal: ${todayXp}/${dailyGoal} XP`}
              >
                <div className="flex justify-between text-[10px] font-bold text-slate-500">
                  <span>Daily</span>
                  <span>
                    {todayXp}/{dailyGoal}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-brand-green rounded-full transition-all duration-500"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Toggle theme"
              >
                {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={openSettings}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Open settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 pb-20 lg:pb-10">{children}</main>
      </div>

      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-1 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/' || pathname.startsWith('/stage/')
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-extrabold ${
                active ? 'text-brand-blue' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.short}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
