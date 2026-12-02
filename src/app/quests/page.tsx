'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, ShoppingBag, Heart, Shield, Zap, CheckCircle2, Bot, Gem } from 'lucide-react';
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

  const shop = [
    { id: 'heart_refill', icon: Heart, tone: 'text-brand-coral', title: 'Isi ulang nyawa', note: 'Kembali ke 5 nyawa', price: 50 },
    { id: 'streak_freeze', icon: Shield, tone: 'text-brand-sky', title: 'Pelindung beruntun', note: 'Jaga rekor saat libur sehari', price: 80 },
    { id: 'xp_boost', icon: Zap, tone: 'text-amber-500', title: 'XP ganda', note: 'Berlaku 15 menit', price: 60 },
  ];

  return (
    <div className="lp-page !max-w-5xl space-y-7" data-testid="quests-page">
      <header className="home-greet !mb-0">
        <p className="eyebrow">Misi &amp; pencapaian</p>
        <h1>
          Target kecil, <em>kemajuan nyata</em>
        </h1>
        <p>Selesaikan misi harian, tukar permata, dan lihat posisimu di liga latihan.</p>
      </header>

      {message && (
        <div role="status" className="feedback" data-testid="quests-status">
          <p className="font-semibold">{message}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
        <div className="space-y-6">
          <section aria-labelledby="quests-title" className="space-y-3">
            <h2 id="quests-title" className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" aria-hidden="true" /> Misi hari ini
            </h2>
            {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.currentCount / Math.max(1, q.targetCount)) * 100));
              const canClaim = !q.claimed && q.currentCount >= q.targetCount;
              return (
                <div key={q.id} className={`lesson-card p-4 sm:p-5 space-y-3 ${canClaim ? '!border-brand-emerald' : ''}`} data-testid={`quest-${q.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold">{q.title}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{q.description}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-brand-blue dark:text-cyan-300 shrink-0">
                      +{q.rewardGems} <Gem className="w-3.5 h-3.5" aria-label="permata" /> · +{q.rewardXp} XP
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="lesson-progress flex-1" role="progressbar" aria-valuemin={0} aria-valuemax={q.targetCount} aria-valuenow={q.currentCount} aria-label={q.title}>
                      <i style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300">
                      {q.currentCount} / {q.targetCount}
                    </span>
                    {q.claimed ? (
                      <span className="text-brand-green dark:text-emerald-300 text-sm font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => claimQuest(q.id)}
                        className="button button-primary !min-h-[38px] !py-1.5 !px-4 disabled:opacity-40 disabled:shadow-none"
                      >
                        Claim
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          <section aria-labelledby="shop-title" className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <h2 id="shop-title" className="text-xl font-extrabold tracking-tight flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand-blue dark:text-cyan-300" aria-hidden="true" /> Toko permata
              </h2>
              <span className="stat-pill gems" data-testid="shop-gems">
                <Gem className="w-4 h-4" aria-hidden="true" /> {stats?.gems ?? 0}
              </span>
            </div>
            <div className="lesson-card divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
              {shop.map(({ id, icon: Icon, tone, title, note, price }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`buy-${id}`}
                  onClick={() => buyItem(id as Parameters<typeof buyItem>[0])}
                  className="w-full flex items-center gap-4 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Icon className={`w-6 h-6 shrink-0 ${tone}`} aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold">{title}</span>
                    <span className="block text-sm text-slate-500 dark:text-slate-400">{note}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-extrabold text-brand-blue dark:text-cyan-300">
                    {price} <Gem className="w-4 h-4" aria-label="permata" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="lesson-card p-5 sm:p-6 space-y-4" aria-labelledby="league-title">
          <div>
            <h2 id="league-title" className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <Bot className="w-5 h-5 text-brand-purple dark:text-violet-300" aria-hidden="true" /> {league?.tierName || 'Practice League'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Week {league?.weekKey} • Your Rank: #{league?.userRank ?? '-'}
            </p>
          </div>

          <p className="id-note !text-sm">
            <Bot className="w-4 h-4" aria-hidden="true" />
            <span>{league?.notice || 'Practice League uses deterministic local bot rivals (no online server or real players).'}</span>
          </p>

          <ol className="max-h-[520px] overflow-y-auto -mx-2 px-2">
            {(league?.entries || []).map((entry, idx) => (
              <li
                key={entry.id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm ${
                  entry.isUser ? 'bg-pulse-mint dark:bg-none dark:bg-slate-800 font-extrabold' : ''
                }`}
              >
                <span className="w-6 text-right font-extrabold tabular-nums text-slate-500 dark:text-slate-400">{idx + 1}</span>
                <span
                  className={`w-8 h-8 shrink-0 grid place-items-center rounded-full text-xs font-extrabold ${
                    entry.isUser ? 'bg-pulse text-brand-ink' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                  aria-hidden="true"
                >
                  {entry.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="flex-1 min-w-0 truncate">
                  {entry.name}
                  <span className="ml-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{entry.badge}</span>
                </span>
                <span className="font-extrabold tabular-nums">{entry.weeklyXp} XP</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
