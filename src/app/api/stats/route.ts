export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
} from '@/db';
import { userStats } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const stats = getOrRefreshProfileStats(profileId, tz);
    return NextResponse.json(stats);
  } catch (error) {
    console.error('GET /api/stats error:', error);
    return NextResponse.json({ error: 'Failed to load user stats' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();

    const stats = getOrRefreshProfileStats(profileId, tz);

    if (body.action === 'lose_heart') {
      const nextHearts = Math.max(0, stats.hearts - 1);
      const heartsUpdatedAt =
        nextHearts < stats.maxHearts
          ? stats.heartsUpdatedAt || new Date().toISOString()
          : null;
      db.update(userStats)
        .set({ hearts: nextHearts, heartsUpdatedAt })
        .where(eq(userStats.id, profileId))
        .run();
      return NextResponse.json({ ...stats, hearts: nextHearts, heartsUpdatedAt });
    }

    if (body.dailyXpGoal !== undefined) {
      const dailyXpGoal = Number(body.dailyXpGoal);
      if (![30, 50, 100].includes(dailyXpGoal)) {
        return NextResponse.json({ error: 'Invalid daily XP goal' }, { status: 400 });
      }
      db.update(userStats)
        .set({ dailyXpGoal })
        .where(eq(userStats.id, profileId))
        .run();
    }

    if (body.timezone && typeof body.timezone === 'string') {
      db.update(userStats)
        .set({ timezone: body.timezone })
        .where(eq(userStats.id, profileId))
        .run();
    }

    const updated = getOrRefreshProfileStats(profileId, tz);
    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/stats error:', error);
    return NextResponse.json({ error: 'Failed to update stats' }, { status: 500 });
  }
}
