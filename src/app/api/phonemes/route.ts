import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  bumpQuestProgress,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
} from '@/db';

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const correctCount = Math.max(0, Number(body.correctCount ?? 0));
    const totalCount = Math.max(1, Number(body.totalCount ?? 1));

    const stats = getOrRefreshProfileStats(profileId, tz);
    const xpEarned = Math.max(5, correctCount * 3);
    const gemsEarned = correctCount === totalCount ? 10 : 4;

    applyActivityXp(profileId, xpEarned, {
      gemsDelta: gemsEarned,
      speakingMinsDelta: 1,
      timeZone: tz,
      extraStats: {
        phonemeDrillsCompleted: stats.phonemeDrillsCompleted + totalCount,
      },
    });
    bumpQuestProgress(profileId, 'phoneme_drills', totalCount, tz);

    return NextResponse.json({
      success: true,
      xpEarned,
      gemsEarned,
      phonemeDrillsCompleted: stats.phonemeDrillsCompleted + totalCount,
    });
  } catch (error) {
    console.error('POST /api/phonemes error:', error);
    return NextResponse.json({ error: 'Failed to log phoneme drill' }, { status: 500 });
  }
}
