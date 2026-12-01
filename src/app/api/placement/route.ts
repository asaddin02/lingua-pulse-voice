import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  db,
  ensureDbInitialized,
  ensureProfileInitialized,
  getActiveProfileId,
  getRequestTimezone,
} from '@/db';
import { CefrBaseLevel, CefrPlusLevel, stageProgress, userStats } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { loadPlacementBank } from '@/lib/content-loader';
import {
  computePlacementResult,
  createPlacementSession,
  pickNextPlacementQuestion,
  recordPlacementAnswer,
  PlacementSessionState,
} from '@/lib/placement';

const UNIT_START_STAGE: Record<number, number> = {
  1: 1,
  2: 81,
  3: 166,
  4: 251,
  5: 336,
  6: 421,
};

const UNIT_TO_CEFR: Record<number, CefrBaseLevel> = {
  1: 'A1',
  2: 'A2',
  3: 'B1',
  4: 'B2',
  5: 'C1',
  6: 'C2',
};

export async function GET() {
  const bank = loadPlacementBank();
  return NextResponse.json({
    totalItems: bank.length,
    levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    offlineCapable: true,
  });
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    ensureProfileInitialized(profileId);

    const body = await req.json();
    const action = String(body.action || 'start');
    const bank = loadPlacementBank();

    // Action 1: Start adaptive staircase session (works 100% offline!)
    if (action === 'start' || action === 'generate') {
      const targetUnitNumber = Number(body.targetUnitNumber || 3);
      const startLevel: CefrBaseLevel = UNIT_TO_CEFR[targetUnitNumber] || 'B1';
      const maxQuestions = action === 'generate' ? 8 : 12;
      const state = createPlacementSession(startLevel, maxQuestions);
      const nextQuestion = pickNextPlacementQuestion(bank, state);

      // For backwards compatibility if caller expects a batch of questions
      if (action === 'generate' && body.legacyBatch) {
        const batch = bank.filter((q) => q.cefrLevel === startLevel).slice(0, 6);
        return NextResponse.json({ questions: batch, offline: true });
      }

      return NextResponse.json({
        state,
        question: nextQuestion,
        totalBankSize: bank.length,
        offline: true,
      });
    }

    // Action 2: Submit one adaptive answer and get next staircase question or final result
    if (action === 'answer') {
      const state = body.state as PlacementSessionState;
      const questionId = String(body.questionId || '');
      const selectedOption = String(body.selectedOption || '');
      const question = bank.find((q) => q.id === questionId);
      if (!state || !question) {
        return NextResponse.json({ error: 'Invalid placement state or question' }, { status: 400 });
      }

      const { nextState, isCorrect, finished } = recordPlacementAnswer(
        state,
        question,
        selectedOption
      );

      if (finished) {
        const result = computePlacementResult(nextState);
        return NextResponse.json({
          isCorrect,
          explanation: question.explanation,
          correctAnswer: question.correctAnswer,
          state: nextState,
          finished: true,
          result,
        });
      }

      const nextQuestion = pickNextPlacementQuestion(bank, nextState);
      if (!nextQuestion) {
        const result = computePlacementResult(nextState);
        return NextResponse.json({
          isCorrect,
          explanation: question.explanation,
          correctAnswer: question.correctAnswer,
          state: nextState,
          finished: true,
          result,
        });
      }

      return NextResponse.json({
        isCorrect,
        explanation: question.explanation,
        correctAnswer: question.correctAnswer,
        state: nextState,
        finished: false,
        question: nextQuestion,
      });
    }

    // Action 3: Unlock unit / stages based on adaptive placement result or targetUnitNumber
    if (action === 'unlock') {
      const targetUnitNumber = Number(body.targetUnitNumber || 2);
      const unlockStageId = Number(
        body.unlockStageId || UNIT_START_STAGE[targetUnitNumber] || 81
      );
      const detectedCefr = (body.detectedCefr ||
        UNIT_TO_CEFR[targetUnitNumber] ||
        'A2') as CefrPlusLevel;

      const clampedStage = Math.max(1, Math.min(500, unlockStageId));

      for (let sid = 1; sid < clampedStage; sid++) {
        const existing = db
          .select()
          .from(stageProgress)
          .where(
            and(
              eq(stageProgress.profileId, profileId),
              eq(stageProgress.stageId, sid)
            )
          )
          .get();
        if (!existing) {
          db.insert(stageProgress)
            .values({
              profileId,
              stageId: sid,
              status: 'completed',
              stars: 1,
              crowns: 1,
              legendary: false,
            })
            .run();
        } else if (existing.status !== 'completed') {
          db.update(stageProgress)
            .set({ status: 'completed', stars: Math.max(1, existing.stars) })
            .where(eq(stageProgress.id, existing.id))
            .run();
        }
      }

      const targetExisting = db
        .select()
        .from(stageProgress)
        .where(
          and(
            eq(stageProgress.profileId, profileId),
            eq(stageProgress.stageId, clampedStage)
          )
        )
        .get();
      if (!targetExisting) {
        db.insert(stageProgress)
          .values({
            profileId,
            stageId: clampedStage,
            status: 'unlocked',
            stars: 0,
            crowns: 0,
            legendary: false,
          })
          .run();
      } else if (targetExisting.status === 'locked') {
        db.update(stageProgress)
          .set({ status: 'unlocked' })
          .where(eq(stageProgress.id, targetExisting.id))
          .run();
      }

      db.update(userStats)
        .set({
          detectedCefr,
          currentStageId: clampedStage,
        })
        .where(eq(userStats.id, profileId))
        .run();

      applyActivityXp(profileId, 50, { gemsDelta: 30, timeZone: tz });

      return NextResponse.json({
        passed: true,
        detectedCefr,
        unlockedStageId: clampedStage,
        message: `Placement complete! Unlocked up to Stage ${clampedStage} (${detectedCefr}).`,
      });
    }

    return NextResponse.json({ error: 'Unknown placement action' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/placement error:', error);
    return NextResponse.json({ error: 'Placement request failed' }, { status: 500 });
  }
}
