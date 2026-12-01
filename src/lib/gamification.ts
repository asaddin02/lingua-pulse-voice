import { AchievementDef } from './types';

export const HEART_REGEN_MINUTES = 30;

/**
 * Returns YYYY-MM-DD in the specified IANA timezone (defaults to UTC if invalid).
 */
export function getLocalDateString(now: Date = new Date(), timeZone = 'UTC'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
    return now.toISOString().slice(0, 10);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function diffCalendarDays(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

export interface StreakState {
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string | null;
  streakFreezes: number;
  todayXp: number;
}

export interface StreakCheckResult extends StreakState {
  freezesConsumed: number;
  streakReset: boolean;
}

/**
 * Evaluates streak status on read (without recording new activity).
 * Consumes streak freezes automatically if days were missed and freezes cover the gap.
 */
export function evaluateStreakOnRead(
  state: StreakState,
  now: Date = new Date(),
  timeZone = 'UTC'
): StreakCheckResult {
  const today = getLocalDateString(now, timeZone);
  if (!state.lastActiveDate) {
    return { ...state, freezesConsumed: 0, streakReset: false };
  }

  const diff = diffCalendarDays(state.lastActiveDate, today);
  if (diff <= 0) {
    return { ...state, freezesConsumed: 0, streakReset: false };
  }

  if (diff === 1) {
    // Active yesterday; streak still alive, todayXp resets for the new day
    return {
      ...state,
      todayXp: 0,
      freezesConsumed: 0,
      streakReset: false,
    };
  }

  // Missed (diff - 1) full days
  const missedDays = diff - 1;
  if (state.streakDays > 0 && state.streakFreezes >= missedDays) {
    return {
      streakDays: state.streakDays,
      longestStreak: Math.max(state.longestStreak, state.streakDays),
      lastActiveDate: state.lastActiveDate,
      streakFreezes: state.streakFreezes - missedDays,
      todayXp: 0,
      freezesConsumed: missedDays,
      streakReset: false,
    };
  }

  return {
    streakDays: 0,
    longestStreak: Math.max(state.longestStreak, state.streakDays),
    lastActiveDate: state.lastActiveDate,
    streakFreezes: state.streakFreezes,
    todayXp: 0,
    freezesConsumed: 0,
    streakReset: state.streakDays > 0,
  };
}

/**
 * Records a completed learning activity and updates streak + todayXp.
 */
export function recordStreakActivity(
  state: StreakState,
  xpEarned: number,
  now: Date = new Date(),
  timeZone = 'UTC'
): StreakCheckResult {
  const today = getLocalDateString(now, timeZone);
  if (!state.lastActiveDate) {
    const nextStreak = 1;
    return {
      streakDays: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: today,
      streakFreezes: state.streakFreezes,
      todayXp: xpEarned,
      freezesConsumed: 0,
      streakReset: false,
    };
  }

  const diff = diffCalendarDays(state.lastActiveDate, today);
  if (diff <= 0) {
    const nextStreak = Math.max(1, state.streakDays);
    return {
      streakDays: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: today,
      streakFreezes: state.streakFreezes,
      todayXp: state.todayXp + xpEarned,
      freezesConsumed: 0,
      streakReset: false,
    };
  }

  if (diff === 1) {
    const nextStreak = state.streakDays + 1;
    return {
      streakDays: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: today,
      streakFreezes: state.streakFreezes,
      todayXp: xpEarned,
      freezesConsumed: 0,
      streakReset: false,
    };
  }

  const missedDays = diff - 1;
  if (state.streakDays > 0 && state.streakFreezes >= missedDays) {
    const nextStreak = state.streakDays + 1;
    return {
      streakDays: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: today,
      streakFreezes: state.streakFreezes - missedDays,
      todayXp: xpEarned,
      freezesConsumed: missedDays,
      streakReset: false,
    };
  }

  return {
    streakDays: 1,
    longestStreak: Math.max(state.longestStreak, 1),
    lastActiveDate: today,
    streakFreezes: state.streakFreezes,
    todayXp: xpEarned,
    freezesConsumed: 0,
    streakReset: state.streakDays > 0,
  };
}

/**
 * Deterministic heart regeneration: +1 heart every HEART_REGEN_MINUTES minutes.
 */
export function computeRegeneratedHearts(
  hearts: number,
  maxHearts: number,
  heartsUpdatedAt: string | null,
  now: Date = new Date()
): { hearts: number; heartsUpdatedAt: string | null; nextRegenInMinutes: number | null } {
  if (hearts >= maxHearts) {
    return { hearts: maxHearts, heartsUpdatedAt: null, nextRegenInMinutes: null };
  }
  if (!heartsUpdatedAt) {
    return {
      hearts,
      heartsUpdatedAt: now.toISOString(),
      nextRegenInMinutes: HEART_REGEN_MINUTES,
    };
  }
  const elapsedMs = Math.max(0, now.getTime() - new Date(heartsUpdatedAt).getTime());
  const regenStepMs = HEART_REGEN_MINUTES * 60 * 1000;
  const gained = Math.floor(elapsedMs / regenStepMs);

  if (gained <= 0) {
    const remainingMs = regenStepMs - elapsedMs;
    return {
      hearts,
      heartsUpdatedAt,
      nextRegenInMinutes: Math.max(1, Math.ceil(remainingMs / 60000)),
    };
  }

  const nextHearts = Math.min(maxHearts, hearts + gained);
  if (nextHearts >= maxHearts) {
    return { hearts: maxHearts, heartsUpdatedAt: null, nextRegenInMinutes: null };
  }

  const newTimestamp = new Date(
    new Date(heartsUpdatedAt).getTime() + gained * regenStepMs
  ).toISOString();
  const remainingMs = regenStepMs - (now.getTime() - new Date(newTimestamp).getTime());

  return {
    hearts: nextHearts,
    heartsUpdatedAt: newTimestamp,
    nextRegenInMinutes: Math.max(1, Math.ceil(remainingMs / 60000)),
  };
}

export interface QuestTemplate {
  questKey: string;
  title: string;
  description: string;
  targetCount: number;
  rewardGems: number;
  rewardXp: number;
}

const DAILY_QUEST_POOL: QuestTemplate[] = [
  {
    questKey: 'earn_xp',
    title: 'Daily XP Sprint',
    description: 'Earn 50 XP across stages, reviews, or practice tests',
    targetCount: 50,
    rewardGems: 30,
    rewardXp: 25,
  },
  {
    questKey: 'complete_stages',
    title: 'Path Explorer',
    description: 'Complete 2 stages on your 500-stage English path',
    targetCount: 2,
    rewardGems: 40,
    rewardXp: 30,
  },
  {
    questKey: 'srs_reviews',
    title: 'Memory Keeper',
    description: 'Complete 5 spaced repetition reviews in Mistake Vault',
    targetCount: 5,
    rewardGems: 35,
    rewardXp: 25,
  },
  {
    questKey: 'phoneme_drills',
    title: 'Ear Trainer',
    description: 'Complete 5 minimal-pair listening drills in Phoneme Lab',
    targetCount: 5,
    rewardGems: 30,
    rewardXp: 20,
  },
  {
    questKey: 'perfect_stage',
    title: 'Sharp Precision',
    description: 'Finish 1 stage with 90%+ accuracy',
    targetCount: 1,
    rewardGems: 45,
    rewardXp: 35,
  },
  {
    questKey: 'exam_practice',
    title: 'Test Readiness',
    description: 'Complete 1 exam-style practice test section',
    targetCount: 1,
    rewardGems: 50,
    rewardXp: 40,
  },
];

function hashDateSeed(dateStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically picks 3 daily quests for a given YYYY-MM-DD date.
 * Always includes earn_xp and complete_stages + 1 rotating offline-compatible quest.
 */
export function generateDeterministicQuestsForDate(dateStr: string): QuestTemplate[] {
  const seed = hashDateSeed(dateStr);
  const rotating = DAILY_QUEST_POOL.slice(2);
  const third = rotating[seed % rotating.length];
  return [DAILY_QUEST_POOL[0], DAILY_QUEST_POOL[1], third];
}

export interface AchievementMetrics {
  streakDays: number;
  longestStreak: number;
  xp: number;
  gems: number;
  stagesCompleted: number;
  legendaryStages: number;
  totalCrowns: number;
  perfectStages: number;
  unit1Completed: number;
  unit2Completed: number;
  unit3Completed: number;
  unit4Completed: number;
  unit5Completed: number;
  unit6Completed: number;
  srsReviewsCompleted: number;
  phonemeDrillsCompleted: number;
  testsCompleted: number;
  mistakesMastered: number;
}

export function evaluateUnlockedAchievements(
  defs: AchievementDef[],
  metrics: AchievementMetrics,
  alreadyUnlocked: Set<string>
): string[] {
  const newlyUnlocked: string[] = [];
  const metricRecord = metrics as unknown as Record<string, number>;
  for (const def of defs) {
    if (alreadyUnlocked.has(def.id)) continue;
    const val = metricRecord[def.metric] ?? 0;
    if (val >= def.target) {
      newlyUnlocked.push(def.id);
    }
  }
  return newlyUnlocked;
}
