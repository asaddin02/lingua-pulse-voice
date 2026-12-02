'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Flame,
  Zap,
  Settings,
  Sun,
  Moon,
  Map,
  Mic,
  BookMarked,
  Play,
} from 'lucide-react';
import { useApp } from './AppContext';

function getCefrFromStage(stageId: number): string {
  if (stageId <= 20) return 'A1';
  if (stageId <= 40) return 'A2';
  if (stageId <= 60) return 'B1';
  if (stageId <= 80) return 'B2';
  if (stageId <= 100) return 'C1';
  return 'C2';
}

export default function TopGamificationBar() {
  const pathname = usePathname();
  const { stats, settings, openSettings, toggleTheme } = useApp();

  const currentStageId = stats?.currentStageId ?? 1;
  const cefr = getCefrFromStage(currentStageId);
  const dailyGoal = stats?.dailyXpGoal ?? settings.dailyXpGoal ?? 50;
  const todayXp = stats?.todayXp ?? 0;
  const dailyPct = Math.min(100, Math.round((todayXp / Math.max(1, dailyGoal)) * 100));

  const navItems = [
    { href: '/', label: 'Path', icon: Map },
    { href: '/live', label: 'AI Live Coach', icon: Mic },
    { href: '/review', label: 'Mistake Vault', icon: BookMarked },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* Brand + Nav */}
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-green to-emerald-500 flex items-center justify-center text-white font-black text-lg shadow-sm group-hover:scale-105 transition">
              L
            </div>
            <span className="font-black text-lg tracking-tight hidden sm:inline">
              Lingua<span className="text-brand-green">Pulse</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                    active
                      ? 'bg-brand-blue/15 text-brand-blue border border-brand-blue/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden md:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Gamification Metrics */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Streak */}
          <div
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-500/10 text-brand-orange font-extrabold text-xs sm:text-sm"
            title="Daily Streak"
          >
            <Flame className="w-4 h-4 fill-brand-orange" />
            <span>{stats?.streakDays ?? 0}</span>
          </div>

          {/* Total XP */}
          <div
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-brand-gold font-extrabold text-xs sm:text-sm"
            title="Total XP"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>{stats?.xp ?? 0}</span>
          </div>

          {/* Daily XP Progress */}
          <div
            className="hidden lg:flex flex-col w-28 gap-1"
            title={`Daily Goal: ${todayXp}/${dailyGoal} XP`}
          >
            <div className="flex justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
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

          {/* CEFR Badge */}
          <span className="px-2.5 py-1 rounded-lg bg-brand-purple/15 text-brand-purple font-black text-xs border border-brand-purple/30">
            {cefr}
          </span>

          {/* Quick Jump to Current Stage */}
          <Link
            href={`/stage/${currentStageId}`}
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-green text-white font-extrabold text-xs border-b-2 border-brand-greenDark hover:brightness-105 active:border-b-0 active:translate-y-0.5 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Stage {currentStageId}
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Toggle theme"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={openSettings}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Open settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
