import { CefrBaseLevel, CefrPlusLevel } from '@/db/schema';
import { PlacementQuestion } from './types';

const CEFR_ORDER: CefrBaseLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export interface PlacementSessionState {
  currentLevelIndex: number; // 0..5
  consecutiveCorrect: number;
  askedIds: string[];
  answers: Array<{
    questionId: string;
    cefrLevel: CefrBaseLevel;
    correct: boolean;
  }>;
  maxQuestions: number;
}

export function createPlacementSession(startLevel: CefrBaseLevel = 'B1', maxQuestions = 12): PlacementSessionState {
  const idx = Math.max(0, CEFR_ORDER.indexOf(startLevel));
  return {
    currentLevelIndex: idx,
    consecutiveCorrect: 0,
    askedIds: [],
    answers: [],
    maxQuestions,
  };
}

export function pickNextPlacementQuestion(
  bank: PlacementQuestion[],
  state: PlacementSessionState
): PlacementQuestion | null {
  if (state.answers.length >= state.maxQuestions) return null;
  const asked = new Set(state.askedIds);
  const targetLevel = CEFR_ORDER[state.currentLevelIndex];

  // Try exact target level first, then nearest neighbor
  const exact = bank.find((q) => q.cefrLevel === targetLevel && !asked.has(q.id));
  if (exact) return exact;

  for (let offset = 1; offset < CEFR_ORDER.length; offset++) {
    const up = CEFR_ORDER[state.currentLevelIndex + offset];
    if (up) {
      const match = bank.find((q) => q.cefrLevel === up && !asked.has(q.id));
      if (match) return match;
    }
    const down = CEFR_ORDER[state.currentLevelIndex - offset];
    if (down) {
      const match = bank.find((q) => q.cefrLevel === down && !asked.has(q.id));
      if (match) return match;
    }
  }
  return null;
}

/**
 * Staircase adaptive algorithm:
 * - 2 consecutive correct at current level -> step up 1 CEFR band
 * - 1 wrong -> step down 1 CEFR band (floor A1)
 */
export function recordPlacementAnswer(
  state: PlacementSessionState,
  question: PlacementQuestion,
  selectedOption: string
): { nextState: PlacementSessionState; isCorrect: boolean; finished: boolean } {
  const isCorrect =
    selectedOption.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();

  let nextLevelIndex = state.currentLevelIndex;
  let consecutiveCorrect = isCorrect ? state.consecutiveCorrect + 1 : 0;

  if (isCorrect && consecutiveCorrect >= 2) {
    nextLevelIndex = Math.min(CEFR_ORDER.length - 1, state.currentLevelIndex + 1);
    consecutiveCorrect = 0;
  } else if (!isCorrect) {
    nextLevelIndex = Math.max(0, state.currentLevelIndex - 1);
  }

  const nextState: PlacementSessionState = {
    ...state,
    currentLevelIndex: nextLevelIndex,
    consecutiveCorrect,
    askedIds: [...state.askedIds, question.id],
    answers: [
      ...state.answers,
      { questionId: question.id, cefrLevel: question.cefrLevel, correct: isCorrect },
    ],
  };

  const finished = nextState.answers.length >= nextState.maxQuestions;
  return { nextState, isCorrect, finished };
}

export function computePlacementResult(state: PlacementSessionState): {
  detectedCefr: CefrPlusLevel;
  recommendedUnit: number;
  unlockStageId: number;
  accuracy: number;
  correctCount: number;
  totalCount: number;
} {
  const totalCount = state.answers.length;
  const correctCount = state.answers.filter((a) => a.correct).length;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  // Weighted level estimate from correct answers + final staircase band
  const levelScores = CEFR_ORDER.map((_, idx) => {
    const atLevel = state.answers.filter((a) => CEFR_ORDER.indexOf(a.cefrLevel) === idx);
    if (atLevel.length === 0) return null;
    const rate = atLevel.filter((a) => a.correct).length / atLevel.length;
    return { idx, rate, count: atLevel.length };
  }).filter((x): x is { idx: number; rate: number; count: number } => x !== null);

  let highestMastered = 0;
  for (const s of levelScores) {
    if (s.rate >= 0.65) {
      highestMastered = Math.max(highestMastered, s.idx);
    }
  }

  const blendedIdx = Math.round((highestMastered + state.currentLevelIndex) / 2);
  const baseLevel = CEFR_ORDER[Math.max(0, Math.min(CEFR_ORDER.length - 1, blendedIdx))];
  const isPlus = accuracy >= 75 && state.consecutiveCorrect >= 1;
  const detectedCefr: CefrPlusLevel = isPlus ? (`${baseLevel}+` as CefrPlusLevel) : baseLevel;

  const unitMap: Record<CefrBaseLevel, { unit: number; stage: number; plusStage: number }> = {
    A1: { unit: 1, stage: 1, plusStage: 41 },
    A2: { unit: 2, stage: 81, plusStage: 124 },
    B1: { unit: 3, stage: 166, plusStage: 209 },
    B2: { unit: 4, stage: 251, plusStage: 294 },
    C1: { unit: 5, stage: 336, plusStage: 379 },
    C2: { unit: 6, stage: 421, plusStage: 461 },
  };

  const target = unitMap[baseLevel];
  return {
    detectedCefr,
    recommendedUnit: target.unit,
    unlockStageId: isPlus ? target.plusStage : target.stage,
    accuracy,
    correctCount,
    totalCount,
  };
}
