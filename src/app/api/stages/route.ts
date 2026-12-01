export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized, ensureProfileInitialized, getActiveProfileId } from '@/db';
import { stages, stageProgress } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { loadStageContent } from '@/lib/content-loader';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    ensureProfileInitialized(profileId);

    const allStages = db
      .select({
        id: stages.id,
        unitNumber: stages.unitNumber,
        unitTitle: stages.unitTitle,
        cefrLevel: stages.cefrLevel,
        cefrPlus: stages.cefrPlus,
        stageNumber: stages.stageNumber,
        title: stages.title,
        grammarFocus: stages.grammarFocus,
        vocabTheme: stages.vocabTheme,
        stageType: stages.stageType,
      })
      .from(stages)
      .orderBy(asc(stages.id))
      .all();

    const progRows = db
      .select()
      .from(stageProgress)
      .where(eq(stageProgress.profileId, profileId))
      .all();
    const progMap = new Map(progRows.map((p) => [p.stageId, p]));

    const merged = allStages.map((s) => {
      const p = progMap.get(s.id);
      return {
        ...s,
        status: p?.status ?? (s.id === 1 ? 'unlocked' : 'locked'),
        stars: p?.stars ?? 0,
        crowns: p?.crowns ?? 0,
        legendary: Boolean(p?.legendary),
        contentStatus: loadStageContent(s.id)?.contentStatus ?? 'draft',
      };
    });

    return NextResponse.json({ stages: merged });
  } catch (error) {
    console.error('GET /api/stages error:', error);
    return NextResponse.json({ error: 'Failed to fetch stages' }, { status: 500 });
  }
}
