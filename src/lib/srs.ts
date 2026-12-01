export interface SrsState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  nextReviewAt: string; // ISO string
  lastReviewedAt: string | null;
}

export const DEFAULT_SRS_STATE: Omit<SrsState, 'nextReviewAt'> = {
  repetitions: 0,
  intervalDays: 1,
  easeFactor: 2.5,
  lapses: 0,
  lastReviewedAt: null,
};

/**
 * Standard SuperMemo SM-2 algorithm.
 * quality: 0..5 (0-2 = fail/lapse, 3 = hard, 4 = good, 5 = easy)
 */
export function sm2Review(
  current: Pick<SrsState, 'repetitions' | 'intervalDays' | 'easeFactor' | 'lapses'>,
  quality: number,
  now: Date = new Date()
): SrsState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { repetitions, intervalDays, easeFactor, lapses } = current;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  // Update ease factor (minimum 1.3)
  const nextEase = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, Number(nextEase.toFixed(2)));

  const nextDate = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function isCardDue(nextReviewAt: string, now: Date = new Date()): boolean {
  const dueTime = new Date(nextReviewAt).getTime();
  if (Number.isNaN(dueTime)) return true;
  return dueTime <= now.getTime();
}

export function accuracyToQuality(correct: boolean, score = 100): number {
  if (!correct) return score >= 50 ? 2 : 1;
  if (score >= 95) return 5;
  if (score >= 80) return 4;
  return 3;
}
