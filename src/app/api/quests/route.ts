export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  db,
  ensureDbInitialized,
  ensureDailyQuests,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
  getTodayDateString,
} from '@/db';
import { dailyQuests, profiles, xpHistory } from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';
import { buildPracticeLeague } from '@/lib/league';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const today = getTodayDateString(tz);
    ensureDailyQuests(profileId, today);

    const quests = db
      .select()
      .from(dailyQuests)
      .where(
        and(
          eq(dailyQuests.profileId, profileId),
          eq(dailyQuests.questDate, today)
        )
      )
      .all();

    const profile = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
    const stats = getOrRefreshProfileStats(profileId, tz);

    const recentXpRows = db
      .select()
      .from(xpHistory)
      .where(eq(xpHistory.profileId, profileId))
      .orderBy(desc(xpHistory.activityDate))
      .limit(7)
      .all();
    const weeklyXp = recentXpRows.reduce((acc, r) => acc + r.xpEarned, 0);

    const league = buildPracticeLeague(
      profile?.name || 'You',
      profile?.avatar || '🌱',
      weeklyXp,
      stats.xp
    );

    return NextResponse.json({ quests, league });
  } catch (error) {
    console.error('GET /api/quests error:', error);
    return NextResponse.json({ error: 'Failed to load quests' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const questId = Number(body.questId);

    const quest = db
      .select()
      .from(dailyQuests)
      .where(and(eq(dailyQuests.id, questId), eq(dailyQuests.profileId, profileId)))
      .get();
    if (!quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 });
    }
    if (quest.claimed) {
      return NextResponse.json({ error: 'Already claimed' }, { status: 400 });
    }
    if (quest.currentCount < quest.targetCount) {
      return NextResponse.json({ error: 'Quest not completed yet' }, { status: 400 });
    }

    db.update(dailyQuests)
      .set({ claimed: true })
      .where(eq(dailyQuests.id, questId))
      .run();

    applyActivityXp(profileId, quest.rewardXp, {
      gemsDelta: quest.rewardGems,
      timeZone: tz,
    });

    return NextResponse.json({
      success: true,
      rewardGems: quest.rewardGems,
      rewardXp: quest.rewardXp,
    });
  } catch (error) {
    console.error('POST /api/quests error:', error);
    return NextResponse.json({ error: 'Failed to claim quest' }, { status: 500 });
  }
}
