import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  bumpQuestProgress,
  db,
  ensureDbInitialized,
  ensureProfileInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
  syncAchievementsForProfile,
  upsertSrsCardFromExercise,
} from '@/db';
import { stages, stageProgress, mistakes } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

interface WrongAnswerInput {
  itemKey?: string;
  originalText: string;
  expectedOrCorrected: string;
  pronunciationIssue?: string | null;
  category?: 'intonation' | 'pronunciation' | 'grammar' | 'vocabulary';
  explanation: string;
  prompt?: string;
}

interface ExerciseResultInput {
  id: string;
  prompt: string;
  expectedAnswer: string;
  explanation?: string;
  category?: 'intonation' | 'pronunciation' | 'grammar' | 'vocabulary';
  correct: boolean;
  score?: number;
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    ensureProfileInitialized(profileId);

    const stageId = Number(params.id);
    if (Number.isNaN(stageId) || stageId < 1 || stageId > 500) {
      return NextResponse.json({ error: 'Invalid stage ID' }, { status: 400 });
    }

    const body = await req.json();
    const unlimitedHearts = Boolean(body.unlimitedHearts);
    const currentStats = getOrRefreshProfileStats(profileId, tz);
    if (!unlimitedHearts && currentStats.hearts <= 0) {
      return NextResponse.json(
        {
          error: 'OUT_OF_HEARTS',
          message: 'You have 0 hearts remaining. Practice in Mistake Vault or refill in the Shop before completing a stage.',
        },
        { status: 403 }
      );
    }
    const accuracy = Math.max(0, Math.min(100, Number(body.accuracy ?? 100)));
    const wrongAnswers = (body.wrongAnswers ?? []) as WrongAnswerInput[];
    const exerciseResults = (body.exerciseResults ?? []) as ExerciseResultInput[];
    const legendaryAttempt = Boolean(body.legendaryAttempt);

    const stage = db.select().from(stages).where(eq(stages.id, stageId)).get();
    if (!stage) {
      return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    }

    const existingProg = db
      .select()
      .from(stageProgress)
      .where(
        and(
          eq(stageProgress.profileId, profileId),
          eq(stageProgress.stageId, stageId)
        )
      )
      .get();

    const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
    const bestStars = Math.max(existingProg?.stars ?? 0, earnedStars);
    const nextCrowns = Math.min(5, (existingProg?.crowns ?? 0) + (accuracy >= 80 ? 1 : 0));
    const unlockedLegendary =
      Boolean(existingProg?.legendary) || (legendaryAttempt && accuracy >= 90);
    const bestAccuracy = Math.max(existingProg?.bestAccuracy ?? 0, accuracy);
    const completions = (existingProg?.completions ?? 0) + 1;

    if (existingProg) {
      db.update(stageProgress)
        .set({
          status: 'completed',
          stars: bestStars,
          crowns: nextCrowns,
          legendary: unlockedLegendary,
          bestAccuracy,
          completions,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(stageProgress.id, existingProg.id))
        .run();
    } else {
      db.insert(stageProgress)
        .values({
          profileId,
          stageId,
          status: 'completed',
          stars: bestStars,
          crowns: nextCrowns,
          legendary: unlockedLegendary,
          bestAccuracy,
          completions: 1,
        })
        .run();
    }

    // Unlock next stage for this profile
    const nextStageId = stageId < 500 ? stageId + 1 : 500;
    if (stageId < 500) {
      const nextProg = db
        .select()
        .from(stageProgress)
        .where(
          and(
            eq(stageProgress.profileId, profileId),
            eq(stageProgress.stageId, nextStageId)
          )
        )
        .get();
      if (!nextProg) {
        db.insert(stageProgress)
          .values({
            profileId,
            stageId: nextStageId,
            status: 'unlocked',
            stars: 0,
            crowns: 0,
            legendary: false,
          })
          .run();
      } else if (nextProg.status === 'locked') {
        db.update(stageProgress)
          .set({ status: 'unlocked' })
          .where(eq(stageProgress.id, nextProg.id))
          .run();
      }
    }

    // Log wrong answers to Mistakes & SM-2 SRS
    for (const item of wrongAnswers) {
      if (!item.expectedOrCorrected) continue;
      db.insert(mistakes)
        .values({
          profileId,
          source: 'stage',
          category: item.category || (item.pronunciationIssue ? 'pronunciation' : 'grammar'),
          originalText: item.originalText || '(skipped)',
          expectedOrCorrected: item.expectedOrCorrected,
          pronunciationIssue: item.pronunciationIssue ?? null,
          explanation: item.explanation || 'Review this structure and try again.',
          mastered: false,
        })
        .run();

      upsertSrsCardFromExercise(profileId, {
        itemKey: item.itemKey || `stage:${stageId}:${item.expectedOrCorrected.slice(0, 40)}`,
        stageId,
        category: item.category || 'grammar',
        prompt: item.prompt || `Fix or recall: ${item.originalText}`,
        expectedAnswer: item.expectedOrCorrected,
        explanation: item.explanation || '',
        correct: false,
        score: 0,
      });
    }

    // Update SM-2 SRS for all tracked exercises
    for (const res of exerciseResults) {
      upsertSrsCardFromExercise(profileId, {
        itemKey: `stage:${stageId}:${res.id}`,
        stageId,
        category: res.category || 'grammar',
        prompt: res.prompt,
        expectedAnswer: res.expectedAnswer,
        explanation: res.explanation || '',
        correct: res.correct,
        score: res.score ?? (res.correct ? 100 : 0),
      });
    }

    const stats = getOrRefreshProfileStats(profileId, tz);
    const streakBonus = Math.min(20, Math.max(1, stats.streakDays) * 2);
    const baseXp = (legendaryAttempt ? 35 : 20) + streakBonus;
    const boostActive = stats.xpBoostUntil && new Date(stats.xpBoostUntil) > new Date();
    const earnedXp = boostActive ? baseXp * 2 : baseXp;
    const earnedGems = earnedStars === 3 ? 20 : earnedStars === 2 ? 12 : 8;

    applyActivityXp(profileId, earnedXp, {
      gemsDelta: earnedGems,
      stagesDelta: 1,
      timeZone: tz,
      extraStats: {
        currentStageId: Math.max(stats.currentStageId, nextStageId),
      },
    });

    bumpQuestProgress(profileId, 'complete_stages', 1, tz);
    if (accuracy >= 90) {
      bumpQuestProgress(profileId, 'perfect_stage', 1, tz);
    }

    const newlyUnlockedAchievements = syncAchievementsForProfile(profileId);
    const updatedStats = getOrRefreshProfileStats(profileId, tz);

    return NextResponse.json({
      success: true,
      stageId,
      nextStageId,
      earnedStars,
      crowns: nextCrowns,
      earnedXp,
      earnedGems,
      boostActive: Boolean(boostActive),
      unlockedLegendary,
      newlyUnlockedAchievements,
      stats: updatedStats,
    });
  } catch (error) {
    console.error('POST /api/stage/[id]/complete error:', error);
    return NextResponse.json({ error: 'Failed to complete stage' }, { status: 500 });
  }
}
