import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';
import type { NextRequest } from 'next/server';
import * as schema from './schema';
import { generate500Stages } from './seed-curriculum';
import { STANDARDIZED_TESTS_36 } from './seed-tests';
import { and, count, eq } from 'drizzle-orm';
import {
  computeRegeneratedHearts,
  evaluateStreakOnRead,
  evaluateUnlockedAchievements,
  generateDeterministicQuestsForDate,
  getLocalDateString,
  recordStreakActivity,
  AchievementMetrics,
} from '@/lib/gamification';
import { loadAchievements } from '@/lib/content-loader';
import { accuracyToQuality, DEFAULT_SRS_STATE, sm2Review } from '@/lib/srs';

const dbPath = path.join(process.cwd(), 'local.db');
const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');

export const db = drizzle(sqlite, { schema });
export { sqlite };

let initialized = false;

function addColumnIfMissing(table: string, column: string, definition: string) {
  const cols = sqlite.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function getTodayDateString(timeZone = 'UTC'): string {
  return getLocalDateString(new Date(), timeZone);
}

/**
 * Resolves the active profile ID from request headers/query/cookies,
 * falling back to the first profile in the database.
 */
export function getActiveProfileId(req?: NextRequest | Request): number {
  ensureDbInitialized();
  let candidate: number | null = null;

  if (req) {
    const headerVal = req.headers.get('x-profile-id');
    if (headerVal && /^\d+$/.test(headerVal.trim())) {
      candidate = Number(headerVal.trim());
    }
    if (!candidate && 'nextUrl' in req && req.nextUrl) {
      const q = req.nextUrl.searchParams.get('profileId');
      if (q && /^\d+$/.test(q)) candidate = Number(q);
    }
    if (!candidate) {
      const cookieHeader = req.headers.get('cookie') || '';
      const match = cookieHeader.match(/(?:^|;\s*)lp_profile_id=(\d+)/);
      if (match) candidate = Number(match[1]);
    }
  }

  if (candidate) {
    const exists = db
      .select({ id: schema.profiles.id })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, candidate))
      .get();
    if (exists) return exists.id;
  }

  const first = db.select({ id: schema.profiles.id }).from(schema.profiles).get();
  return first?.id ?? 1;
}

export function getRequestTimezone(req?: NextRequest | Request, fallback = 'UTC'): string {
  const tz = req?.headers.get('x-timezone')?.trim();
  if (tz) {
    try {
      Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
      return tz;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function ensureProfileInitialized(profileId: number) {
  const existingStats = db
    .select()
    .from(schema.userStats)
    .where(eq(schema.userStats.id, profileId))
    .get();

  if (!existingStats) {
    const prof = db
      .select()
      .from(schema.profiles)
      .where(eq(schema.profiles.id, profileId))
      .get();
    db.insert(schema.userStats)
      .values({
        id: profileId,
        profileId,
        timezone: prof?.timezone || 'UTC',
      })
      .run();
  }

  // Ensure stage 1 is unlocked for this profile
  const stage1Prog = db
    .select()
    .from(schema.stageProgress)
    .where(
      and(
        eq(schema.stageProgress.profileId, profileId),
        eq(schema.stageProgress.stageId, 1)
      )
    )
    .get();
  if (!stage1Prog) {
    db.insert(schema.stageProgress)
      .values({
        profileId,
        stageId: 1,
        status: 'unlocked',
        stars: 0,
        crowns: 0,
        legendary: false,
      })
      .run();
  }
}

export function getOrRefreshProfileStats(profileId: number, requestTz?: string) {
  ensureProfileInitialized(profileId);
  const stats = db
    .select()
    .from(schema.userStats)
    .where(eq(schema.userStats.id, profileId))
    .get()!;

  const tz = requestTz || stats.timezone || 'UTC';
  const now = new Date();
  const streakEval = evaluateStreakOnRead(
    {
      streakDays: stats.streakDays,
      longestStreak: stats.longestStreak,
      lastActiveDate: stats.lastActiveDate,
      streakFreezes: stats.streakFreezes,
      todayXp: stats.todayXp,
    },
    now,
    tz
  );

  const heartEval = computeRegeneratedHearts(
    stats.hearts,
    stats.maxHearts,
    stats.heartsUpdatedAt,
    now
  );

  const needsUpdate =
    streakEval.todayXp !== stats.todayXp ||
    streakEval.streakDays !== stats.streakDays ||
    streakEval.streakFreezes !== stats.streakFreezes ||
    heartEval.hearts !== stats.hearts ||
    heartEval.heartsUpdatedAt !== stats.heartsUpdatedAt ||
    tz !== stats.timezone;

  if (needsUpdate) {
    db.update(schema.userStats)
      .set({
        todayXp: streakEval.todayXp,
        streakDays: streakEval.streakDays,
        longestStreak: streakEval.longestStreak,
        streakFreezes: streakEval.streakFreezes,
        hearts: heartEval.hearts,
        heartsUpdatedAt: heartEval.heartsUpdatedAt,
        timezone: tz,
      })
      .where(eq(schema.userStats.id, profileId))
      .run();
  }

  return {
    ...stats,
    todayXp: streakEval.todayXp,
    streakDays: streakEval.streakDays,
    longestStreak: streakEval.longestStreak,
    streakFreezes: streakEval.streakFreezes,
    hearts: heartEval.hearts,
    heartsUpdatedAt: heartEval.heartsUpdatedAt,
    nextHeartRegenMinutes: heartEval.nextRegenInMinutes,
    timezone: tz,
  };
}

export function applyActivityXp(
  profileId: number,
  xpEarned: number,
  options?: {
    gemsDelta?: number;
    stagesDelta?: number;
    speakingMinsDelta?: number;
    timeZone?: string;
    extraStats?: Partial<typeof schema.userStats.$inferInsert>;
  }
) {
  const stats = getOrRefreshProfileStats(profileId, options?.timeZone);
  const tz = options?.timeZone || stats.timezone || 'UTC';
  const now = new Date();
  const updatedStreak = recordStreakActivity(
    {
      streakDays: stats.streakDays,
      longestStreak: stats.longestStreak,
      lastActiveDate: stats.lastActiveDate,
      streakFreezes: stats.streakFreezes,
      todayXp: stats.todayXp,
    },
    xpEarned,
    now,
    tz
  );

  db.update(schema.userStats)
    .set({
      xp: stats.xp + xpEarned,
      gems: stats.gems + (options?.gemsDelta ?? 0),
      streakDays: updatedStreak.streakDays,
      longestStreak: updatedStreak.longestStreak,
      lastActiveDate: updatedStreak.lastActiveDate,
      streakFreezes: updatedStreak.streakFreezes,
      todayXp: updatedStreak.todayXp,
      timezone: tz,
      ...(options?.extraStats ?? {}),
    })
    .where(eq(schema.userStats.id, profileId))
    .run();

  if (xpEarned > 0) {
    bumpQuestProgress(profileId, 'earn_xp', xpEarned, tz);
  }
  recordXpHistory(
    profileId,
    xpEarned,
    options?.stagesDelta ?? 0,
    options?.speakingMinsDelta ?? 0,
    tz
  );
  syncAchievementsForProfile(profileId);
}

export function ensureDailyQuests(profileId: number, today: string) {
  const existing = db
    .select({ value: count() })
    .from(schema.dailyQuests)
    .where(
      and(
        eq(schema.dailyQuests.profileId, profileId),
        eq(schema.dailyQuests.questDate, today)
      )
    )
    .get();

  if (!existing || existing.value === 0) {
    const templates = generateDeterministicQuestsForDate(today);
    for (const q of templates) {
      db.insert(schema.dailyQuests)
        .values({
          profileId,
          questDate: today,
          questKey: q.questKey,
          title: q.title,
          description: q.description,
          targetCount: q.targetCount,
          currentCount: 0,
          rewardGems: q.rewardGems,
          rewardXp: q.rewardXp,
          claimed: false,
        })
        .run();
    }
  }
}

export function bumpQuestProgress(
  profileId: number,
  questKey: string,
  delta: number,
  timeZone = 'UTC'
) {
  const today = getTodayDateString(timeZone);
  ensureDailyQuests(profileId, today);
  const rows = db
    .select()
    .from(schema.dailyQuests)
    .where(
      and(
        eq(schema.dailyQuests.profileId, profileId),
        eq(schema.dailyQuests.questDate, today)
      )
    )
    .all();

  for (const row of rows) {
    if (row.questKey === questKey && !row.claimed) {
      const next = Math.min(row.targetCount, row.currentCount + delta);
      db.update(schema.dailyQuests)
        .set({ currentCount: next })
        .where(eq(schema.dailyQuests.id, row.id))
        .run();
    }
  }
}

export function recordXpHistory(
  profileId: number,
  xpEarned: number,
  stagesDelta = 0,
  speakingMinsDelta = 0,
  timeZone = 'UTC'
) {
  const today = getTodayDateString(timeZone);
  const row = db
    .select()
    .from(schema.xpHistory)
    .where(
      and(
        eq(schema.xpHistory.profileId, profileId),
        eq(schema.xpHistory.activityDate, today)
      )
    )
    .get();

  if (row) {
    db.update(schema.xpHistory)
      .set({
        xpEarned: row.xpEarned + xpEarned,
        stagesCompleted: row.stagesCompleted + stagesDelta,
        speakingMinutes: row.speakingMinutes + speakingMinsDelta,
      })
      .where(eq(schema.xpHistory.id, row.id))
      .run();
  } else {
    db.insert(schema.xpHistory)
      .values({
        profileId,
        activityDate: today,
        xpEarned,
        stagesCompleted: stagesDelta,
        speakingMinutes: speakingMinsDelta,
      })
      .run();
  }
}

export function upsertSrsCardFromExercise(
  profileId: number,
  input: {
    itemKey: string;
    stageId?: number | null;
    category?: 'intonation' | 'pronunciation' | 'grammar' | 'vocabulary';
    prompt: string;
    expectedAnswer: string;
    explanation?: string;
    exerciseJson?: string | null;
    correct: boolean;
    score?: number;
  }
) {
  const existing = db
    .select()
    .from(schema.srsCards)
    .where(
      and(
        eq(schema.srsCards.profileId, profileId),
        eq(schema.srsCards.itemKey, input.itemKey)
      )
    )
    .get();

  const quality = accuracyToQuality(input.correct, input.score ?? (input.correct ? 100 : 0));
  const now = new Date();

  if (existing) {
    const next = sm2Review(
      {
        repetitions: existing.repetitions,
        intervalDays: existing.intervalDays,
        easeFactor: existing.easeFactor,
        lapses: existing.lapses,
      },
      quality,
      now
    );
    db.update(schema.srsCards)
      .set({
        repetitions: next.repetitions,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        lapses: next.lapses,
        nextReviewAt: next.nextReviewAt,
        lastReviewedAt: next.lastReviewedAt,
      })
      .where(eq(schema.srsCards.id, existing.id))
      .run();
  } else {
    const next = sm2Review(DEFAULT_SRS_STATE, quality, now);
    // If wrong on first encounter, make due immediately so Mistake Vault picks it up right away
    const nextReviewAt = input.correct ? next.nextReviewAt : now.toISOString();
    db.insert(schema.srsCards)
      .values({
        profileId,
        itemKey: input.itemKey,
        stageId: input.stageId ?? null,
        category: input.category ?? 'grammar',
        prompt: input.prompt,
        expectedAnswer: input.expectedAnswer,
        explanation: input.explanation ?? '',
        exerciseJson: input.exerciseJson ?? null,
        repetitions: next.repetitions,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        lapses: next.lapses,
        nextReviewAt,
        lastReviewedAt: next.lastReviewedAt,
      })
      .run();
  }
}

export function syncAchievementsForProfile(profileId: number): string[] {
  const defs = loadAchievements();
  if (defs.length === 0) return [];

  const stats = db
    .select()
    .from(schema.userStats)
    .where(eq(schema.userStats.id, profileId))
    .get();
  if (!stats) return [];

  const progressRows = db
    .select()
    .from(schema.stageProgress)
    .where(eq(schema.stageProgress.profileId, profileId))
    .all();

  const stageMeta = db
    .select({ id: schema.stages.id, unitNumber: schema.stages.unitNumber })
    .from(schema.stages)
    .all();
  const unitByStage = new Map(stageMeta.map((s) => [s.id, s.unitNumber]));

  const completed = progressRows.filter((p) => p.status === 'completed');
  const unitCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const p of completed) {
    const u = unitByStage.get(p.stageId) ?? 0;
    if (u >= 1 && u <= 6) unitCounts[u]++;
  }

  const testsCompleted =
    db
      .select({ value: count() })
      .from(schema.testAttempts)
      .where(eq(schema.testAttempts.profileId, profileId))
      .get()?.value ?? 0;

  const mistakesMastered =
    db
      .select({ value: count() })
      .from(schema.mistakes)
      .where(
        and(eq(schema.mistakes.profileId, profileId), eq(schema.mistakes.mastered, true))
      )
      .get()?.value ?? 0;

  const metrics: AchievementMetrics = {
    streakDays: stats.streakDays,
    longestStreak: Math.max(stats.longestStreak, stats.streakDays),
    xp: stats.xp,
    gems: stats.gems,
    stagesCompleted: completed.length,
    legendaryStages: progressRows.filter((p) => p.legendary).length,
    totalCrowns: progressRows.reduce((acc, p) => acc + p.crowns, 0),
    perfectStages: progressRows.filter((p) => p.bestAccuracy >= 100).length,
    unit1Completed: unitCounts[1],
    unit2Completed: unitCounts[2],
    unit3Completed: unitCounts[3],
    unit4Completed: unitCounts[4],
    unit5Completed: unitCounts[5],
    unit6Completed: unitCounts[6],
    srsReviewsCompleted: stats.srsReviewsCompleted,
    phonemeDrillsCompleted: stats.phonemeDrillsCompleted,
    testsCompleted,
    mistakesMastered,
  };

  const unlockedRows = db
    .select({ achievementId: schema.userAchievements.achievementId })
    .from(schema.userAchievements)
    .where(eq(schema.userAchievements.profileId, profileId))
    .all();
  const unlockedSet = new Set(unlockedRows.map((r) => r.achievementId));

  const newlyUnlocked = evaluateUnlockedAchievements(defs, metrics, unlockedSet);
  for (const id of newlyUnlocked) {
    db.insert(schema.userAchievements)
      .values({ profileId, achievementId: id })
      .onConflictDoNothing()
      .run();
  }
  return newlyUnlocked;
}

export function ensureDbInitialized() {
  if (initialized) return;

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT 'Learner',
      avatar TEXT NOT NULL DEFAULT '🌱',
      timezone TEXT NOT NULL DEFAULT 'UTC',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      id INTEGER PRIMARY KEY,
      profile_id INTEGER NOT NULL DEFAULT 1,
      detected_cefr TEXT NOT NULL DEFAULT 'A1',
      estimated_ielts_band REAL NOT NULL DEFAULT 4.0,
      estimated_toefl_score INTEGER NOT NULL DEFAULT 35,
      xp INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      daily_xp_goal INTEGER NOT NULL DEFAULT 50,
      today_xp INTEGER NOT NULL DEFAULT 0,
      current_stage_id INTEGER NOT NULL DEFAULT 1,
      hearts INTEGER NOT NULL DEFAULT 5,
      max_hearts INTEGER NOT NULL DEFAULT 5,
      hearts_updated_at TEXT,
      gems INTEGER NOT NULL DEFAULT 150,
      streak_freezes INTEGER NOT NULL DEFAULT 1,
      xp_boost_until TEXT,
      pronunciation_score INTEGER NOT NULL DEFAULT 72,
      intonation_score INTEGER NOT NULL DEFAULT 70,
      fluency_score INTEGER NOT NULL DEFAULT 74,
      grammar_score INTEGER NOT NULL DEFAULT 75,
      vocab_score INTEGER NOT NULL DEFAULT 73,
      total_speaking_turns INTEGER NOT NULL DEFAULT 0,
      phoneme_drills_completed INTEGER NOT NULL DEFAULT 0,
      srs_reviews_completed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS stages (
      id INTEGER PRIMARY KEY,
      unit_number INTEGER NOT NULL,
      unit_title TEXT NOT NULL,
      cefr_level TEXT NOT NULL,
      cefr_plus TEXT NOT NULL DEFAULT 'A1',
      stage_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      grammar_focus TEXT NOT NULL,
      vocab_theme TEXT NOT NULL,
      stage_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'locked',
      stars INTEGER NOT NULL DEFAULT 0,
      crowns INTEGER NOT NULL DEFAULT 0,
      legendary INTEGER NOT NULL DEFAULT 0,
      cached_exercises_json TEXT
    );

    CREATE TABLE IF NOT EXISTS stage_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      stage_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'locked',
      stars INTEGER NOT NULL DEFAULT 0,
      crowns INTEGER NOT NULL DEFAULT 0,
      legendary INTEGER NOT NULL DEFAULT 0,
      best_accuracy INTEGER NOT NULL DEFAULT 0,
      completions INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(profile_id, stage_id)
    );

    CREATE TABLE IF NOT EXISTS srs_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      item_key TEXT NOT NULL,
      stage_id INTEGER,
      category TEXT NOT NULL DEFAULT 'grammar',
      prompt TEXT NOT NULL,
      expected_answer TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      exercise_json TEXT,
      repetitions INTEGER NOT NULL DEFAULT 0,
      interval_days INTEGER NOT NULL DEFAULT 1,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      lapses INTEGER NOT NULL DEFAULT 0,
      next_review_at TEXT NOT NULL,
      last_reviewed_at TEXT,
      UNIQUE(profile_id, item_key)
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      achievement_id TEXT NOT NULL,
      unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(profile_id, achievement_id)
    );

    CREATE TABLE IF NOT EXISTS test_catalog (
      id INTEGER PRIMARY KEY,
      category TEXT NOT NULL,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      target_skills_json TEXT NOT NULL,
      scoring_scale TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS test_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      test_id INTEGER NOT NULL,
      score_label TEXT NOT NULL,
      detected_cefr TEXT NOT NULL DEFAULT 'B1',
      numeric_score REAL NOT NULL,
      subscores_json TEXT NOT NULL,
      detailed_report_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      source TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'grammar',
      original_text TEXT NOT NULL,
      expected_or_corrected TEXT NOT NULL,
      pronunciation_issue TEXT,
      explanation TEXT NOT NULL,
      mastered INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS live_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      scenario_title TEXT NOT NULL,
      messages_json TEXT NOT NULL,
      avg_fluency_score INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS daily_quests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      quest_date TEXT NOT NULL,
      quest_key TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      target_count INTEGER NOT NULL,
      current_count INTEGER NOT NULL DEFAULT 0,
      reward_gems INTEGER NOT NULL DEFAULT 25,
      reward_xp INTEGER NOT NULL DEFAULT 20,
      claimed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS xp_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL DEFAULT 1,
      activity_date TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      stages_completed INTEGER NOT NULL DEFAULT 0,
      speaking_minutes INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Safe migrations for pre-existing databases
  addColumnIfMissing('user_stats', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing('user_stats', 'longest_streak', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('user_stats', 'timezone', "TEXT NOT NULL DEFAULT 'UTC'");
  addColumnIfMissing('user_stats', 'hearts_updated_at', 'TEXT');
  addColumnIfMissing('user_stats', 'phoneme_drills_completed', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('user_stats', 'srs_reviews_completed', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('stages', 'cefr_plus', "TEXT NOT NULL DEFAULT 'A1'");
  addColumnIfMissing('stages', 'crowns', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('test_attempts', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing('mistakes', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing('live_sessions', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing('daily_quests', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing('xp_history', 'profile_id', 'INTEGER NOT NULL DEFAULT 1');

  // Ensure default profile exists
  const profileCount = db.select({ value: count() }).from(schema.profiles).get();
  if (!profileCount || profileCount.value === 0) {
    db.insert(schema.profiles)
      .values({ id: 1, name: 'Learner', avatar: '🌱', timezone: 'UTC' })
      .run();
  }

  // Seed / sync 500 stages with deterministic cefr_plus
  const allStages = generate500Stages();
  const upsertStages = sqlite.transaction((rows: typeof allStages) => {
    const stmt = sqlite.prepare(`
      INSERT INTO stages (
        id, unit_number, unit_title, cefr_level, cefr_plus, stage_number,
        title, grammar_focus, vocab_theme, stage_type, status, stars, legendary
      ) VALUES (
        @id, @unitNumber, @unitTitle, @cefrLevel, @cefrPlus, @stageNumber,
        @title, @grammarFocus, @vocabTheme, @stageType, @status, @stars, @legendary
      )
      ON CONFLICT(id) DO UPDATE SET
        unit_number = excluded.unit_number,
        unit_title = excluded.unit_title,
        cefr_level = excluded.cefr_level,
        cefr_plus = excluded.cefr_plus,
        stage_number = excluded.stage_number,
        title = excluded.title,
        grammar_focus = excluded.grammar_focus,
        vocab_theme = excluded.vocab_theme,
        stage_type = excluded.stage_type
    `);
    for (const row of rows) {
      stmt.run({ ...row, legendary: row.legendary ? 1 : 0 });
    }
  });
  upsertStages(allStages);

  // Seed / sync 36 practice tests (honest naming)
  const upsertTests = sqlite.transaction((rows: typeof STANDARDIZED_TESTS_36) => {
    const stmt = sqlite.prepare(`
      INSERT INTO test_catalog (
        id, category, code, title, description,
        duration_minutes, target_skills_json, scoring_scale
      ) VALUES (
        @id, @category, @code, @title, @description,
        @durationMinutes, @targetSkillsJson, @scoringScale
      )
      ON CONFLICT(id) DO UPDATE SET
        category = excluded.category,
        code = excluded.code,
        title = excluded.title,
        description = excluded.description,
        duration_minutes = excluded.duration_minutes,
        target_skills_json = excluded.target_skills_json,
        scoring_scale = excluded.scoring_scale
    `);
    for (const row of rows) {
      stmt.run(row);
    }
  });
  upsertTests(STANDARDIZED_TESTS_36);

  ensureProfileInitialized(1);
  ensureDailyQuests(1, getTodayDateString('UTC'));
  initialized = true;
}
