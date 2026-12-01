import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, ensureDbInitialized, ensureProfileInitialized, getActiveProfileId } from '@/db';
import {
  profiles,
  userStats,
  stageProgress,
  srsCards,
  mistakes,
  userAchievements,
  xpHistory,
  CefrPlusLevel,
} from '@/db/schema';
import { eq } from 'drizzle-orm';

const ImportSchema = z.object({
  schemaVersion: z.number().int().min(1),
  profile: z
    .object({
      name: z.string().min(1),
      avatar: z.string().optional(),
      timezone: z.string().optional(),
    })
    .optional(),
  stats: z
    .object({
      detectedCefr: z.string().optional(),
      xp: z.number().optional(),
      streakDays: z.number().optional(),
      longestStreak: z.number().optional(),
      lastActiveDate: z.string().nullable().optional(),
      dailyXpGoal: z.number().optional(),
      todayXp: z.number().optional(),
      currentStageId: z.number().optional(),
      hearts: z.number().optional(),
      gems: z.number().optional(),
      streakFreezes: z.number().optional(),
    })
    .optional(),
  stageProgress: z
    .array(
      z.object({
        stageId: z.number().int().min(1).max(500),
        status: z.enum(['locked', 'unlocked', 'completed']),
        stars: z.number().int().min(0).max(3).optional(),
        crowns: z.number().int().min(0).max(5).optional(),
        legendary: z.boolean().optional(),
        bestAccuracy: z.number().int().min(0).max(100).optional(),
      })
    )
    .optional(),
  srsCards: z
    .array(
      z.object({
        itemKey: z.string().min(1),
        stageId: z.number().nullable().optional(),
        category: z.enum(['intonation', 'pronunciation', 'grammar', 'vocabulary']).optional(),
        prompt: z.string(),
        expectedAnswer: z.string(),
        explanation: z.string().optional(),
        repetitions: z.number().int().min(0).optional(),
        intervalDays: z.number().int().min(1).optional(),
        easeFactor: z.number().min(1.3).optional(),
        lapses: z.number().int().min(0).optional(),
        nextReviewAt: z.string(),
      })
    )
    .optional(),
  mistakes: z
    .array(
      z.object({
        source: z.enum(['stage', 'live_tutor', 'test', 'phoneme_lab']),
        category: z.enum(['intonation', 'pronunciation', 'grammar', 'vocabulary']).optional(),
        originalText: z.string(),
        expectedOrCorrected: z.string(),
        explanation: z.string(),
        mastered: z.boolean().optional(),
      })
    )
    .optional(),
  achievements: z.array(z.object({ achievementId: z.string().min(1) })).optional(),
  xpHistory: z
    .array(
      z.object({
        activityDate: z.string(),
        xpEarned: z.number().int().min(0),
        stagesCompleted: z.number().int().min(0).optional(),
        speakingMinutes: z.number().int().min(0).optional(),
      })
    )
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const raw = await req.json();
    const parsed = ImportSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid import JSON format', details: parsed.error.issues.slice(0, 5) },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const createNew = Boolean((raw as { createNewProfile?: boolean }).createNewProfile);
    let targetProfileId = getActiveProfileId(req);

    if (createNew) {
      const ins = db
        .insert(profiles)
        .values({
          name: data.profile?.name || 'Imported Profile',
          avatar: data.profile?.avatar || '📥',
          timezone: data.profile?.timezone || 'UTC',
        })
        .run();
      targetProfileId = Number(ins.lastInsertRowid);
      ensureProfileInitialized(targetProfileId);
    } else if (data.profile) {
      db.update(profiles)
        .set({
          name: data.profile.name,
          avatar: data.profile.avatar || '🌱',
          timezone: data.profile.timezone || 'UTC',
        })
        .where(eq(profiles.id, targetProfileId))
        .run();
    }

    if (data.stats) {
      db.update(userStats)
        .set({
          detectedCefr: (data.stats.detectedCefr as CefrPlusLevel) || 'A1',
          xp: data.stats.xp ?? 0,
          streakDays: data.stats.streakDays ?? 0,
          longestStreak: data.stats.longestStreak ?? 0,
          lastActiveDate: data.stats.lastActiveDate ?? null,
          dailyXpGoal: data.stats.dailyXpGoal ?? 50,
          todayXp: data.stats.todayXp ?? 0,
          currentStageId: data.stats.currentStageId ?? 1,
          hearts: data.stats.hearts ?? 5,
          gems: data.stats.gems ?? 150,
          streakFreezes: data.stats.streakFreezes ?? 1,
        })
        .where(eq(userStats.id, targetProfileId))
        .run();
    }

    if (data.stageProgress) {
      db.delete(stageProgress).where(eq(stageProgress.profileId, targetProfileId)).run();
      for (const sp of data.stageProgress) {
        db.insert(stageProgress)
          .values({
            profileId: targetProfileId,
            stageId: sp.stageId,
            status: sp.status,
            stars: sp.stars ?? 0,
            crowns: sp.crowns ?? 0,
            legendary: Boolean(sp.legendary),
            bestAccuracy: sp.bestAccuracy ?? 0,
          })
          .onConflictDoNothing()
          .run();
      }
    }

    if (data.srsCards) {
      db.delete(srsCards).where(eq(srsCards.profileId, targetProfileId)).run();
      for (const card of data.srsCards) {
        db.insert(srsCards)
          .values({
            profileId: targetProfileId,
            itemKey: card.itemKey,
            stageId: card.stageId ?? null,
            category: card.category ?? 'grammar',
            prompt: card.prompt,
            expectedAnswer: card.expectedAnswer,
            explanation: card.explanation ?? '',
            repetitions: card.repetitions ?? 0,
            intervalDays: card.intervalDays ?? 1,
            easeFactor: card.easeFactor ?? 2.5,
            lapses: card.lapses ?? 0,
            nextReviewAt: card.nextReviewAt,
          })
          .onConflictDoNothing()
          .run();
      }
    }

    if (data.mistakes) {
      db.delete(mistakes).where(eq(mistakes.profileId, targetProfileId)).run();
      for (const m of data.mistakes) {
        db.insert(mistakes)
          .values({
            profileId: targetProfileId,
            source: m.source,
            category: m.category ?? 'grammar',
            originalText: m.originalText,
            expectedOrCorrected: m.expectedOrCorrected,
            explanation: m.explanation,
            mastered: Boolean(m.mastered),
          })
          .run();
      }
    }

    if (data.achievements) {
      for (const a of data.achievements) {
        db.insert(userAchievements)
          .values({ profileId: targetProfileId, achievementId: a.achievementId })
          .onConflictDoNothing()
          .run();
      }
    }

    if (data.xpHistory) {
      db.delete(xpHistory).where(eq(xpHistory.profileId, targetProfileId)).run();
      for (const h of data.xpHistory) {
        db.insert(xpHistory)
          .values({
            profileId: targetProfileId,
            activityDate: h.activityDate,
            xpEarned: h.xpEarned,
            stagesCompleted: h.stagesCompleted ?? 0,
            speakingMinutes: h.speakingMinutes ?? 0,
          })
          .run();
      }
    }

    return NextResponse.json({
      success: true,
      profileId: targetProfileId,
      importedStages: data.stageProgress?.length ?? 0,
      importedSrsCards: data.srsCards?.length ?? 0,
    });
  } catch (error) {
    console.error('POST /api/profile/import error:', error);
    return NextResponse.json({ error: 'Failed to import progress' }, { status: 500 });
  }
}
