import { sqliteTable, integer, text, real, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export type CefrBaseLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type CefrPlusLevel =
  | 'Pre-A1'
  | 'A1'
  | 'A1+'
  | 'A2'
  | 'A2+'
  | 'B1'
  | 'B1+'
  | 'B2'
  | 'B2+'
  | 'C1'
  | 'C1+'
  | 'C2'
  | 'C2+';

export const profiles = sqliteTable('profiles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().default('Learner'),
  avatar: text('avatar').notNull().default('🌱'),
  timezone: text('timezone').notNull().default('UTC'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userStats = sqliteTable('user_stats', {
  id: integer('id').primaryKey(), // equals profile.id
  profileId: integer('profile_id').notNull().default(1),
  detectedCefr: text('detected_cefr').$type<CefrPlusLevel>().notNull().default('A1'),
  estimatedIeltsBand: real('estimated_ielts_band').notNull().default(4.0),
  estimatedToeflScore: integer('estimated_toefl_score').notNull().default(35),
  xp: integer('xp').notNull().default(0),
  streakDays: integer('streak_days').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  lastActiveDate: text('last_active_date'), // YYYY-MM-DD in user timezone
  timezone: text('timezone').notNull().default('UTC'),
  dailyXpGoal: integer('daily_xp_goal').notNull().default(50),
  todayXp: integer('today_xp').notNull().default(0),
  currentStageId: integer('current_stage_id').notNull().default(1),
  hearts: integer('hearts').notNull().default(5),
  maxHearts: integer('max_hearts').notNull().default(5),
  heartsUpdatedAt: text('hearts_updated_at'),
  gems: integer('gems').notNull().default(150),
  streakFreezes: integer('streak_freezes').notNull().default(1),
  xpBoostUntil: text('xp_boost_until'),
  pronunciationScore: integer('pronunciation_score').notNull().default(72),
  intonationScore: integer('intonation_score').notNull().default(70),
  fluencyScore: integer('fluency_score').notNull().default(74),
  grammarScore: integer('grammar_score').notNull().default(75),
  vocabScore: integer('vocab_score').notNull().default(73),
  totalSpeakingTurns: integer('total_speaking_turns').notNull().default(0),
  phonemeDrillsCompleted: integer('phoneme_drills_completed').notNull().default(0),
  srsReviewsCompleted: integer('srs_reviews_completed').notNull().default(0),
});

export const stages = sqliteTable('stages', {
  id: integer('id').primaryKey(), // 1 to 500
  unitNumber: integer('unit_number').notNull(), // 1 to 6
  unitTitle: text('unit_title').notNull(),
  cefrLevel: text('cefr_level').$type<CefrBaseLevel>().notNull(),
  cefrPlus: text('cefr_plus').$type<CefrPlusLevel>().notNull().default('A1'),
  stageNumber: integer('stage_number').notNull(), // 1 to 500
  title: text('title').notNull(),
  grammarFocus: text('grammar_focus').notNull(),
  vocabTheme: text('vocab_theme').notNull(),
  stageType: text('stage_type').$type<'lesson' | 'speaking_drill' | 'boss_roleplay'>().notNull(),
  status: text('status').$type<'locked' | 'unlocked' | 'completed'>().notNull().default('locked'),
  stars: integer('stars').notNull().default(0), // 0 to 3
  crowns: integer('crowns').notNull().default(0), // 0 to 5
  legendary: integer('legendary', { mode: 'boolean' }).notNull().default(false),
  cachedExercisesJson: text('cached_exercises_json'),
});

export const stageProgress = sqliteTable(
  'stage_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id').notNull().default(1),
    stageId: integer('stage_id').notNull(),
    status: text('status').$type<'locked' | 'unlocked' | 'completed'>().notNull().default('locked'),
    stars: integer('stars').notNull().default(0),
    crowns: integer('crowns').notNull().default(0),
    legendary: integer('legendary', { mode: 'boolean' }).notNull().default(false),
    bestAccuracy: integer('best_accuracy').notNull().default(0),
    completions: integer('completions').notNull().default(0),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    profileStageIdx: uniqueIndex('stage_progress_profile_stage_idx').on(table.profileId, table.stageId),
  })
);

export const srsCards = sqliteTable(
  'srs_cards',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id').notNull().default(1),
    itemKey: text('item_key').notNull(),
    stageId: integer('stage_id'),
    category: text('category').$type<'intonation' | 'pronunciation' | 'grammar' | 'vocabulary'>().notNull().default('grammar'),
    prompt: text('prompt').notNull(),
    expectedAnswer: text('expected_answer').notNull(),
    explanation: text('explanation').notNull().default(''),
    exerciseJson: text('exercise_json'),
    repetitions: integer('repetitions').notNull().default(0),
    intervalDays: integer('interval_days').notNull().default(1),
    easeFactor: real('ease_factor').notNull().default(2.5),
    lapses: integer('lapses').notNull().default(0),
    nextReviewAt: text('next_review_at').notNull(),
    lastReviewedAt: text('last_reviewed_at'),
  },
  (table) => ({
    profileItemIdx: uniqueIndex('srs_cards_profile_item_idx').on(table.profileId, table.itemKey),
  })
);

export const userAchievements = sqliteTable(
  'user_achievements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id').notNull().default(1),
    achievementId: text('achievement_id').notNull(),
    unlockedAt: text('unlocked_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    profileAchIdx: uniqueIndex('user_achievements_profile_ach_idx').on(table.profileId, table.achievementId),
  })
);

export const testCatalog = sqliteTable('test_catalog', {
  id: integer('id').primaryKey(), // 1 to 36
  category: text('category').notNull(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  targetSkillsJson: text('target_skills_json').notNull(),
  scoringScale: text('scoring_scale').notNull(),
});

export const testAttempts = sqliteTable('test_attempts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().default(1),
  testId: integer('test_id').notNull(),
  scoreLabel: text('score_label').notNull(),
  detectedCefr: text('detected_cefr').$type<CefrPlusLevel>().notNull().default('B1'),
  numericScore: real('numeric_score').notNull(),
  subscoresJson: text('subscores_json').notNull(),
  detailedReportJson: text('detailed_report_json').notNull(),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const mistakes = sqliteTable('mistakes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().default(1),
  source: text('source').$type<'stage' | 'live_tutor' | 'test' | 'phoneme_lab'>().notNull(),
  category: text('category').$type<'intonation' | 'pronunciation' | 'grammar' | 'vocabulary'>().notNull().default('grammar'),
  originalText: text('original_text').notNull(),
  expectedOrCorrected: text('expected_or_corrected').notNull(),
  pronunciationIssue: text('pronunciation_issue'),
  explanation: text('explanation').notNull(),
  mastered: integer('mastered', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const liveSessions = sqliteTable('live_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().default(1),
  scenarioTitle: text('scenario_title').notNull(),
  messagesJson: text('messages_json').notNull(),
  avgFluencyScore: integer('avg_fluency_score').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const dailyQuests = sqliteTable('daily_quests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().default(1),
  questDate: text('quest_date').notNull(),
  questKey: text('quest_key').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  targetCount: integer('target_count').notNull(),
  currentCount: integer('current_count').notNull().default(0),
  rewardGems: integer('reward_gems').notNull().default(25),
  rewardXp: integer('reward_xp').notNull().default(20),
  claimed: integer('claimed', { mode: 'boolean' }).notNull().default(false),
});

export const xpHistory = sqliteTable('xp_history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().default(1),
  activityDate: text('activity_date').notNull(),
  xpEarned: integer('xp_earned').notNull().default(0),
  stagesCompleted: integer('stages_completed').notNull().default(0),
  speakingMinutes: integer('speaking_minutes').notNull().default(0),
});

export type Profile = typeof profiles.$inferSelect;
export type UserStats = typeof userStats.$inferSelect;
export type Stage = typeof stages.$inferSelect;
export type StageProgressRow = typeof stageProgress.$inferSelect;
export type SrsCard = typeof srsCards.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type TestCatalogItem = typeof testCatalog.$inferSelect;
export type TestAttempt = typeof testAttempts.$inferSelect;
export type Mistake = typeof mistakes.$inferSelect;
export type LiveSession = typeof liveSessions.$inferSelect;
export type DailyQuest = typeof dailyQuests.$inferSelect;
export type XpHistory = typeof xpHistory.$inferSelect;
