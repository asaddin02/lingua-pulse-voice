export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  bumpQuestProgress,
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
} from '@/db';
import { srsCards, userStats } from '@/db/schema';
import { and, asc, eq } from 'drizzle-orm';
import { isCardDue, sm2Review } from '@/lib/srs';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const now = new Date();

    const allCards = db
      .select()
      .from(srsCards)
      .where(eq(srsCards.profileId, profileId))
      .orderBy(asc(srsCards.nextReviewAt))
      .all();

    const dueCards = allCards.filter((c) => isCardDue(c.nextReviewAt, now));
    const upcomingCards = allCards.filter((c) => !isCardDue(c.nextReviewAt, now)).slice(0, 20);

    return NextResponse.json({
      dueCards,
      upcomingCards,
      dueCount: dueCards.length,
      totalCards: allCards.length,
    });
  } catch (error) {
    console.error('GET /api/review error:', error);
    return NextResponse.json({ error: 'Failed to load SRS review queue' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const cardId = Number(body.cardId);
    const quality = Number(body.quality ?? 4); // 0..5

    if (Number.isNaN(cardId)) {
      return NextResponse.json({ error: 'Invalid cardId' }, { status: 400 });
    }

    const card = db
      .select()
      .from(srsCards)
      .where(and(eq(srsCards.id, cardId), eq(srsCards.profileId, profileId)))
      .get();

    if (!card) {
      return NextResponse.json({ error: 'SRS card not found' }, { status: 404 });
    }

    const next = sm2Review(
      {
        repetitions: card.repetitions,
        intervalDays: card.intervalDays,
        easeFactor: card.easeFactor,
        lapses: card.lapses,
      },
      quality,
      new Date()
    );

    db.update(srsCards)
      .set({
        repetitions: next.repetitions,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        lapses: next.lapses,
        nextReviewAt: next.nextReviewAt,
        lastReviewedAt: next.lastReviewedAt,
      })
      .where(eq(srsCards.id, card.id))
      .run();

    const stats = getOrRefreshProfileStats(profileId, tz);
    const xpEarned = quality >= 3 ? 10 : 4;
    const nextHearts = quality >= 3 ? Math.min(stats.maxHearts, stats.hearts + 1) : stats.hearts;

    applyActivityXp(profileId, xpEarned, {
      gemsDelta: quality >= 3 ? 5 : 0,
      timeZone: tz,
      extraStats: {
        hearts: nextHearts,
        srsReviewsCompleted: stats.srsReviewsCompleted + 1,
      },
    });
    bumpQuestProgress(profileId, 'srs_reviews', 1, tz);

    return NextResponse.json({
      success: true,
      card: { ...card, ...next },
      xpEarned,
      nextIntervalDays: next.intervalDays,
    });
  } catch (error) {
    console.error('POST /api/review error:', error);
    return NextResponse.json({ error: 'Failed to record SRS review' }, { status: 500 });
  }
}
