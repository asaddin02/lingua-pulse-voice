export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
  syncAchievementsForProfile,
} from '@/db';
import {
  profiles,
  stages,
  stageProgress,
  testAttempts,
  xpHistory,
  mistakes,
  srsCards,
  userAchievements,
} from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import { loadAchievements } from '@/lib/content-loader';
import { isCardDue } from '@/lib/srs';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const stats = getOrRefreshProfileStats(profileId, tz);
    syncAchievementsForProfile(profileId);

    const profile = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
    const allStages = db
      .select({
        id: stages.id,
        unitNumber: stages.unitNumber,
        unitTitle: stages.unitTitle,
        cefrLevel: stages.cefrLevel,
        cefrPlus: stages.cefrPlus,
      })
      .from(stages)
      .all();

    const progRows = db
      .select()
      .from(stageProgress)
      .where(eq(stageProgress.profileId, profileId))
      .all();
    const progMap = new Map(progRows.map((p) => [p.stageId, p]));

    const unitProgress = [1, 2, 3, 4, 5, 6].map((u) => {
      const list = allStages.filter((s) => s.unitNumber === u);
      const completed = list.filter((s) => progMap.get(s.id)?.status === 'completed').length;
      const legendary = list.filter((s) => progMap.get(s.id)?.legendary).length;
      const crowns = list.reduce((acc, s) => acc + (progMap.get(s.id)?.crowns ?? 0), 0);
      return {
        unitNumber: u,
        unitTitle: list[0]?.unitTitle ?? `Unit ${u}`,
        cefrLevel: list[0]?.cefrLevel ?? 'A1',
        total: list.length,
        completed,
        legendary,
        crowns,
      };
    });

    const recentHistory = db
      .select()
      .from(xpHistory)
      .where(eq(xpHistory.profileId, profileId))
      .orderBy(desc(xpHistory.activityDate))
      .limit(7)
      .all()
      .reverse();

    const recentTests = db
      .select()
      .from(testAttempts)
      .where(eq(testAttempts.profileId, profileId))
      .orderBy(desc(testAttempts.id))
      .limit(10)
      .all();

    const allMistakes = db
      .select()
      .from(mistakes)
      .where(eq(mistakes.profileId, profileId))
      .all();

    const mistakeStats = {
      total: allMistakes.length,
      mastered: allMistakes.filter((m) => m.mastered).length,
      intonation: allMistakes.filter((m) => m.category === 'intonation').length,
      pronunciation: allMistakes.filter((m) => m.category === 'pronunciation').length,
      grammar: allMistakes.filter((m) => m.category === 'grammar').length,
      vocabulary: allMistakes.filter((m) => m.category === 'vocabulary').length,
    };

    const allCards = db
      .select()
      .from(srsCards)
      .where(eq(srsCards.profileId, profileId))
      .all();
    const dueSrsCount = allCards.filter((c) => isCardDue(c.nextReviewAt)).length;

    const achDefs = loadAchievements();
    const unlockedRows = db
      .select()
      .from(userAchievements)
      .where(eq(userAchievements.profileId, profileId))
      .all();
    const unlockedMap = new Map(unlockedRows.map((u) => [u.achievementId, u.unlockedAt]));

    const achievements = achDefs.map((def) => ({
      ...def,
      unlocked: unlockedMap.has(def.id),
      unlockedAt: unlockedMap.get(def.id) ?? null,
    }));

    const totalCompleted = progRows.filter((p) => p.status === 'completed').length;
    const totalStars = progRows.reduce((acc, p) => acc + p.stars, 0);
    const totalCrowns = progRows.reduce((acc, p) => acc + p.crowns, 0);

    return NextResponse.json({
      profile,
      stats,
      unitProgress,
      recentHistory,
      recentTests,
      mistakeStats,
      srsStats: {
        totalCards: allCards.length,
        dueCount: dueSrsCount,
      },
      achievements,
      totalCompleted,
      totalStars,
      totalCrowns,
      totalStages: allStages.length,
    });
  } catch (error) {
    console.error('GET /api/profile error:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}
