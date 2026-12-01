export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized, getActiveProfileId } from '@/db';
import {
  profiles,
  userStats,
  stageProgress,
  srsCards,
  mistakes,
  testAttempts,
  userAchievements,
  xpHistory,
} from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);

    const payload = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      profile: db.select().from(profiles).where(eq(profiles.id, profileId)).get(),
      stats: db.select().from(userStats).where(eq(userStats.id, profileId)).get(),
      stageProgress: db
        .select()
        .from(stageProgress)
        .where(eq(stageProgress.profileId, profileId))
        .all(),
      srsCards: db.select().from(srsCards).where(eq(srsCards.profileId, profileId)).all(),
      mistakes: db.select().from(mistakes).where(eq(mistakes.profileId, profileId)).all(),
      testAttempts: db
        .select()
        .from(testAttempts)
        .where(eq(testAttempts.profileId, profileId))
        .all(),
      achievements: db
        .select()
        .from(userAchievements)
        .where(eq(userAchievements.profileId, profileId))
        .all(),
      xpHistory: db.select().from(xpHistory).where(eq(xpHistory.profileId, profileId)).all(),
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="lingua-pulse-profile-${profileId}.json"`,
      },
    });
  } catch (error) {
    console.error('GET /api/profile/export error:', error);
    return NextResponse.json({ error: 'Failed to export progress' }, { status: 500 });
  }
}
