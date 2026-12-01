'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, ShoppingBag, Heart, Shield, Zap, CheckCircle2, Bot } from 'lucide-react';
import { buildApiHeaders } from '@/lib/settings';
import { useApp } from '@/components/AppContext';
import { LeagueEntry } from '@/lib/types';

interface QuestItem {
  id: number;
  questKey: string;
  title: string;
  description: string;
  targetCount: number;
  currentCount: number;
  rewardGems: number;
  rewardXp: number;
  claimed: boolean;
}

interface LeagueData {
  weekKey: string;
  tierName: string;
  notice: string;
  entries: LeagueEntry[];
  userRank: number;
}

export default function QuestsPage() {
  const { stats, settings, activeProfileId, refreshStats } = useApp();
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [league, setLeague] = useState<LeagueData | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch('/api/quests', {
      cache: 'no-store',
      headers: buildApiHeaders(settings, activeProfileId),
    });
    if (res.ok) {
      const data = await res.json();
      setQuests(data.quests || []);
      setLeague(data.league || null);
    }
  }, [settings, activeProfileId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const claimQuest = async (questId: number) => {
    const res = await fetch('/api/quests', {
      method: 'POST',
      headers: buildApiHeaders(settings, activeProfileId),
      body: JSON.stringify({ questId }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage(`Claimed +${data.rewardGems} Gems & +${data.rewardXp} XP!`);
      await loadData();
      await refreshStats();
    } else {
      setMessage(data.error || 'Cannot claim yet');
    }
  };

  const buyItem = async (item: string) => {
    const res = await fetch('/api/shop', {
      method: 'POST',
      headers: buildApiHeaders(settings, activeProfileId),
      body: JSON.stringify({ item }),
    });
    const data = await res.json();
    setMessage(data.message || data.error || 'Done');
    if (res.ok) await refreshStats();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div>
        <span className="text-xs font-black uppercase tracking-wider text-rose-500">
          Deterministic Quests • Gem Shop • Local Practice League
        </span>
        <h1 className="text-2xl font-black mt-0.5">Daily Quests, Shop &amp; Practice League</h1>
      </div>

      {message && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Quests */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-lg font-black flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" /> Today&apos;s Quests
          </h2>
          <div className="space-y-3">
            {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.currentCount / Math.max(1, q.targetCount)) * 100));
              const canClaim = !q.claimed && q.currentCount >= q.targetCount;
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-black text-sm">{q.title}</p>
                      <p className="text-xs text-slate-500">{q.description}</p>
                    </div>
                    <span className="text-xs font-black text-brand-blue shrink-0">
                      +{q.rewardGems} 💎 / +{q.rewardXp} XP
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-brand-green" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500">
                      {q.currentCount} / {q.targetCount}
                    </span>
                    {q.claimed ? (
                      <span className="text-emerald-500 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => claimQuest(q.id)}
                        className="px-3 py-1 rounded-lg bg-brand-green text-white font-black disabled:opacity-40"
                      >
                        Claim
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Gem Shop */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-lg font-black flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-blue" /> Gem Shop ({stats?.gems ?? 0} 💎)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => buyItem('heart_refill')}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-left hover:border-rose-500 space-y-1"
              >
                <Heart className="w-5 h-5 text-rose-500" />
                <p className="font-black text-xs">Refill Hearts</p>
                <p className="text-[11px] font-bold text-brand-blue">50 Gems</p>
              </button>
              <button
                type="button"
                onClick={() => buyItem('streak_freeze')}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-left hover:border-sky-500 space-y-1"
              >
                <Shield className="w-5 h-5 text-sky-500" />
                <p className="font-black text-xs">Streak Freeze</p>
                <p className="text-[11px] font-bold text-brand-blue">80 Gems</p>
              </button>
              <button
                type="button"
                onClick={() => buyItem('xp_boost')}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-left hover:border-amber-500 space-y-1"
              >
                <Zap className="w-5 h-5 text-amber-500" />
                <p className="font-black text-xs">2x XP (15m)</p>
                <p className="text-[11px] font-bold text-brand-blue">60 Gems</p>
              </button>
            </div>
          </div>
        </div>

        {/* Practice League (Clearly Labeled Local Bot Rivals) */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-black flex items-center gap-2">
                <Bot className="w-5 h-5 text-brand-purple" /> {league?.tierName || 'Practice League'}
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Week {league?.weekKey} • Your Rank: #{league?.userRank ?? '-'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-brand-purple/15 text-brand-purple text-[10px] font-black uppercase">
              Local Bots Only
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {league?.notice || 'Practice League uses deterministic local bot rivals (no online server or real players).'}
          </div>

          <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
            {(league?.entries || []).map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border text-xs ${
                  entry.isUser
                    ? 'border-brand-green bg-brand-green/10 font-black'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-center font-black text-slate-400">#{idx + 1}</span>
                  <span className="text-base">{entry.avatar}</span>
                  <span>{entry.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      entry.isBot
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        : 'bg-brand-green text-white'
                    }`}
                  >
                    {entry.badge}
                  </span>
                </div>
                <span className="font-black text-amber-500">{entry.weeklyXp} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
