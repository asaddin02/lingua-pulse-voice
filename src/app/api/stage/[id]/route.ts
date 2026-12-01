export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized, ensureProfileInitialized, getActiveProfileId } from '@/db';
import { stages, stageProgress } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { loadStageContent } from '@/lib/content-loader';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    ensureProfileInitialized(profileId);

    const stageId = Number(params.id);
    if (Number.isNaN(stageId) || stageId < 1 || stageId > 500) {
      return NextResponse.json({ error: 'Invalid stage ID (1-500)' }, { status: 400 });
    }

    const stage = db.select().from(stages).where(eq(stages.id, stageId)).get();
    if (!stage) {
      return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    }

    const prog = db
      .select()
      .from(stageProgress)
      .where(
        and(
          eq(stageProgress.profileId, profileId),
          eq(stageProgress.stageId, stageId)
        )
      )
      .get();

    const staticContent = loadStageContent(stageId);
    const exercises = staticContent
      ? [...staticContent.exercises, ...(staticContent.reviewExercises ?? [])]
      : stage.cachedExercisesJson
        ? JSON.parse(stage.cachedExercisesJson)
        : null;

    return NextResponse.json({
      ...stage,
      status: prog?.status ?? (stageId === 1 ? 'unlocked' : 'locked'),
      stars: prog?.stars ?? 0,
      crowns: prog?.crowns ?? 0,
      legendary: Boolean(prog?.legendary),
      tips: staticContent?.tips ?? null,
      exercises,
      cachedExercises: exercises,
      contentSource: staticContent ? 'static' : 'missing',
      contentStatus: staticContent?.contentStatus ?? 'draft',
    });
  } catch (error) {
    console.error('GET /api/stage/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load stage' }, { status: 500 });
  }
}
