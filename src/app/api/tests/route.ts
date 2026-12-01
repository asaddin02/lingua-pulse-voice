export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized, getActiveProfileId } from '@/db';
import { testCatalog, testAttempts } from '@/db/schema';
import { asc, desc, eq } from 'drizzle-orm';
import { loadExamBank } from '@/lib/content-loader';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);

    const tests = db
      .select()
      .from(testCatalog)
      .orderBy(asc(testCatalog.id))
      .all()
      .map((t) => {
        const bank = loadExamBank(t.id);
        return {
          ...t,
          targetSkills: JSON.parse(t.targetSkillsJson) as string[],
          hasBank: Boolean(bank),
          mcqCount: bank
            ? bank.listeningItems.length +
              bank.readingItems.length +
              bank.grammarVocabItems.length
            : 0,
          speakingCount: bank?.speakingPrompts.length ?? 0,
          writingCount: bank?.writingPrompts.length ?? 0,
        };
      });

    const attempts = db
      .select()
      .from(testAttempts)
      .where(eq(testAttempts.profileId, profileId))
      .orderBy(desc(testAttempts.id))
      .limit(30)
      .all();

    return NextResponse.json({ tests, attempts });
  } catch (error) {
    console.error('GET /api/tests error:', error);
    return NextResponse.json({ error: 'Failed to load test catalog' }, { status: 500 });
  }
}
