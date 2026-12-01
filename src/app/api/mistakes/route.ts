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
  upsertSrsCardFromExercise,
} from '@/db';
import { mistakes } from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const allMistakes = db
      .select()
      .from(mistakes)
      .where(eq(mistakes.profileId, profileId))
      .orderBy(desc(mistakes.id))
      .all();

    return NextResponse.json({ mistakes: allMistakes });
  } catch (error) {
    console.error('GET /api/mistakes error:', error);
    return NextResponse.json({ error: 'Failed to load mistakes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const body = await req.json();
    const inserted = db
      .insert(mistakes)
      .values({
        profileId,
        source: body.source || 'stage',
        category: body.category || 'grammar',
        originalText: String(body.originalText || ''),
        expectedOrCorrected: String(body.expectedOrCorrected || ''),
        pronunciationIssue: body.pronunciationIssue ? String(body.pronunciationIssue) : null,
        explanation: String(body.explanation || ''),
        mastered: false,
      })
      .run();

    const newId = Number(inserted.lastInsertRowid);
    if (body.expectedOrCorrected) {
      upsertSrsCardFromExercise(profileId, {
        itemKey: `mistake:${newId}`,
        category: body.category || 'grammar',
        prompt: `Correct or recall: ${String(body.originalText || '')}`,
        expectedAnswer: String(body.expectedOrCorrected),
        explanation: String(body.explanation || ''),
        correct: false,
        score: 0,
      });
    }

    return NextResponse.json({ id: newId });
  } catch (error) {
    console.error('POST /api/mistakes error:', error);
    return NextResponse.json({ error: 'Failed to save mistake' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const id = Number(body.id);
    const mastered = Boolean(body.mastered ?? true);

    if (Number.isNaN(id)) {
      return NextResponse.json({ error: 'Invalid mistake ID' }, { status: 400 });
    }

    const existing = db
      .select()
      .from(mistakes)
      .where(and(eq(mistakes.id, id), eq(mistakes.profileId, profileId)))
      .get();
    if (!existing) {
      return NextResponse.json({ error: 'Mistake not found' }, { status: 404 });
    }

    db.update(mistakes)
      .set({ mastered })
      .where(eq(mistakes.id, id))
      .run();

    let xpAwarded = 0;
    if (mastered && !existing.mastered) {
      xpAwarded = 10;
      const stats = getOrRefreshProfileStats(profileId, tz);
      applyActivityXp(profileId, 10, {
        gemsDelta: 5,
        speakingMinsDelta: 1,
        timeZone: tz,
        extraStats: {
          hearts: Math.min(stats.maxHearts, stats.hearts + 1),
          srsReviewsCompleted: stats.srsReviewsCompleted + 1,
        },
      });
      bumpQuestProgress(profileId, 'srs_reviews', 1, tz);
    }

    return NextResponse.json({ success: true, xpAwarded });
  } catch (error) {
    console.error('PATCH /api/mistakes error:', error);
    return NextResponse.json({ error: 'Failed to update mistake' }, { status: 500 });
  }
}
