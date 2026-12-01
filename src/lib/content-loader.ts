import { readContentFile, countStageFiles } from '@/lib/content-files';
import {
  AchievementDef,
  ExamBankFile,
  PlacementQuestion,
  StageContentFile,
} from './types';

import speakingGlosses from '../../content/speaking-translations.json';

const speakingTranslations: Record<string, string> = speakingGlosses;

const stageCache = new Map<number, StageContentFile>();
const testCache = new Map<number, ExamBankFile>();
let achievementsCache: AchievementDef[] | null = null;
let placementCache: PlacementQuestion[] | null = null;
let rubricsCache: Record<string, unknown> | null = null;

export function padStageId(stageId: number): string {
  return String(stageId).padStart(4, '0');
}

export function padTestId(testId: number): string {
  return String(testId).padStart(2, '0');
}

export function loadStageContent(stageId: number): StageContentFile | null {
  if (stageCache.has(stageId)) {
    return stageCache.get(stageId)!;
  }
  const raw = readContentFile(`stages/${padStageId(stageId)}.json`);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as StageContentFile;
    for (const exercise of parsed.exercises) {
      if (exercise.type === 'speak_phrase') exercise.indonesianGloss ??= speakingTranslations[exercise.targetSentence];
    }
    stageCache.set(stageId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function countAvailableStageFiles(): number {
  return countStageFiles();
}

export function loadExamBank(testId: number): ExamBankFile | null {
  if (testCache.has(testId)) {
    return testCache.get(testId)!;
  }
  const raw = readContentFile(`tests/${padTestId(testId)}.json`);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as ExamBankFile;
    testCache.set(testId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function loadAchievements(): AchievementDef[] {
  if (achievementsCache) return achievementsCache;
  const raw = readContentFile('achievements.json');
  if (raw === null) return [];
  achievementsCache = JSON.parse(raw) as AchievementDef[];
  return achievementsCache;
}

export function loadPlacementBank(): PlacementQuestion[] {
  if (placementCache) return placementCache;
  const raw = readContentFile('placement-bank.json');
  if (raw === null) return [];
  placementCache = JSON.parse(raw) as PlacementQuestion[];
  return placementCache;
}

export function loadExamRubrics(): Record<string, unknown> {
  if (rubricsCache) return rubricsCache;
  const raw = readContentFile('exam-rubrics.json');
  if (raw === null) return {};
  rubricsCache = JSON.parse(raw) as Record<string, unknown>;
  return rubricsCache;
}

export interface ExamBlueprintEntry {
  testId: number;
  code: string;
  family: string;
  sections: Array<'listening' | 'reading' | 'grammar_vocab' | 'speaking' | 'writing'>;
  forms: string[];
  ieltsParts?: number[];
  usesDataTable?: boolean;
  simplifiedNote?: string;
}

export interface ExamBlueprintsFile {
  version: number;
  scoreConversionTable: Array<{
    minPct: number;
    cefr: string;
    ieltsRange: string;
    toeflRange: string;
    note: string;
  }>;
  tests: ExamBlueprintEntry[];
}

let blueprintsCache: ExamBlueprintsFile | null = null;

export function loadExamBlueprints(): ExamBlueprintsFile | null {
  if (blueprintsCache) return blueprintsCache;
  const raw = readContentFile('tests/blueprints.json');
  if (raw === null) return null;
  blueprintsCache = JSON.parse(raw) as ExamBlueprintsFile;
  return blueprintsCache;
}
