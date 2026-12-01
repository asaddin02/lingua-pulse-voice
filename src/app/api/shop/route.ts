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

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const item = String(body.item || '');

    const stats = getOrRefreshProfileStats(profileId, tz);

    if (item === 'heart_refill') {
      const cost = 50;
      if (stats.gems < cost) {
        return NextResponse.json({ error: 'Not enough Gems (need 50)' }, { status: 400 });
      }
      db.update(userStats)
        .set({ gems: stats.gems - cost, hearts: stats.maxHearts, heartsUpdatedAt: null })
        .where(eq(userStats.id, profileId))
        .run();
      return NextResponse.json({ success: true, message: 'Hearts refilled to full!' });
    }

    if (item === 'streak_freeze') {
      const cost = 80;
      if (stats.gems < cost) {
        return NextResponse.json({ error: 'Not enough Gems (need 80)' }, { status: 400 });
      }
      db.update(userStats)
        .set({ gems: stats.gems - cost, streakFreezes: stats.streakFreezes + 1 })
        .where(eq(userStats.id, profileId))
        .run();
      return NextResponse.json({ success: true, message: 'Streak Freeze equipped!' });
    }

    if (item === 'xp_boost') {
      const cost = 60;
      if (stats.gems < cost) {
        return NextResponse.json({ error: 'Not enough Gems (need 60)' }, { status: 400 });
      }
      const boostUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.update(userStats)
        .set({ gems: stats.gems - cost, xpBoostUntil: boostUntil })
        .where(eq(userStats.id, profileId))
        .run();
      return NextResponse.json({
        success: true,
        message: '2x XP Boost active for 15 minutes!',
        xpBoostUntil: boostUntil,
      });
    }

    if (item === 'practice_heart') {
      const nextHearts = Math.min(stats.maxHearts, stats.hearts + 1);
      db.update(userStats)
        .set({
          hearts: nextHearts,
          heartsUpdatedAt: nextHearts >= stats.maxHearts ? null : stats.heartsUpdatedAt,
        })
        .where(eq(userStats.id, profileId))
        .run();
      return NextResponse.json({ success: true, hearts: nextHearts });
    }

    return NextResponse.json({ error: 'Unknown shop item' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/shop error:', error);
    return NextResponse.json({ error: 'Shop transaction failed' }, { status: 500 });
  }
}
