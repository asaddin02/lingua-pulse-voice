import { LeagueEntry } from './types';

const BOT_ROSTER = [
  { id: 'bot-1', name: 'Nadia (Bot)', avatar: '🦊', pace: 1.35 },
  { id: 'bot-2', name: 'Raka (Bot)', avatar: '🦉', pace: 1.2 },
  { id: 'bot-3', name: 'Siti (Bot)', avatar: '🐝', pace: 1.1 },
  { id: 'bot-4', name: 'Budi (Bot)', avatar: '🐢', pace: 0.95 },
  { id: 'bot-5', name: 'Clara (Bot)', avatar: '🦋', pace: 0.88 },
  { id: 'bot-6', name: 'Kenji (Bot)', avatar: '🐙', pace: 0.8 },
  { id: 'bot-7', name: 'Maya (Bot)', avatar: '🐧', pace: 0.72 },
  { id: 'bot-8', name: 'Liam (Bot)', avatar: '🦁', pace: 0.65 },
  { id: 'bot-9', name: 'Dina (Bot)', avatar: '🐬', pace: 0.58 },
  { id: 'bot-10', name: 'Tariq (Bot)', avatar: '🦅', pace: 0.5 },
  { id: 'bot-11', name: 'Hana (Bot)', avatar: '🐼', pace: 0.42 },
  { id: 'bot-12', name: 'Omar (Bot)', avatar: '🦘', pace: 0.35 },
  { id: 'bot-13', name: 'Elena (Bot)', avatar: '🦢', pace: 0.28 },
  { id: 'bot-14', name: 'Arif (Bot)', avatar: '🦔', pace: 0.2 },
];

export const LEAGUE_TIERS = [
  { name: 'Bronze Practice League', minXp: 0, color: 'text-amber-700' },
  { name: 'Silver Practice League', minXp: 300, color: 'text-slate-500' },
  { name: 'Gold Practice League', minXp: 800, color: 'text-yellow-500' },
  { name: 'Sapphire Practice League', minXp: 1600, color: 'text-blue-500' },
  { name: 'Emerald Practice League', minXp: 3000, color: 'text-emerald-500' },
  { name: 'Diamond Practice League', minXp: 5000, color: 'text-cyan-400' },
];

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getIsoWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function buildPracticeLeague(
  userName: string,
  userAvatar: string,
  userWeeklyXp: number,
  userTotalXp: number,
  now: Date = new Date()
): {
  weekKey: string;
  tierName: string;
  notice: string;
  entries: LeagueEntry[];
  userRank: number;
} {
  const weekKey = getIsoWeekKey(now);
  let seed = 17;
  for (let i = 0; i < weekKey.length; i++) {
    seed = (seed * 31 + weekKey.charCodeAt(i)) % 1000000007;
  }
  const rand = seededRandom(seed);

  // Day-of-week progression (1 = Mon .. 7 = Sun)
  const dayOfWeek = now.getUTCDay() === 0 ? 7 : now.getUTCDay();
  const baseWeeklyScale = Math.max(120, Math.min(600, 65 * dayOfWeek));

  let tier = LEAGUE_TIERS[0];
  for (const t of LEAGUE_TIERS) {
    if (userTotalXp >= t.minXp) tier = t;
  }

  const bots: LeagueEntry[] = BOT_ROSTER.map((bot) => {
    const jitter = 0.85 + rand() * 0.3;
    const weeklyXp = Math.round(baseWeeklyScale * bot.pace * jitter);
    return {
      id: bot.id,
      name: bot.name,
      avatar: bot.avatar,
      weeklyXp,
      isUser: false,
      isBot: true,
      badge: 'Simulated Bot',
    };
  });

  const userEntry: LeagueEntry = {
    id: 'user-self',
    name: userName || 'You',
    avatar: userAvatar || '🌱',
    weeklyXp: userWeeklyXp,
    isUser: true,
    isBot: false,
    badge: 'You',
  };

  const entries = [...bots, userEntry].sort((a, b) => {
    if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
    return a.isUser ? -1 : 1;
  });

  const userRank = entries.findIndex((e) => e.isUser) + 1;

  return {
    weekKey,
    tierName: tier.name,
    notice: 'Practice League uses deterministic local bot rivals (no online server or real players).',
    entries,
    userRank,
  };
}
