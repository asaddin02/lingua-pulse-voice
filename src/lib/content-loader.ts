import fs from 'fs';
import path from 'path';
import {
  AchievementDef,
  ExamBankFile,
  PlacementQuestion,
  StageContentFile,
} from './types';

import speakingGlosses from '../../content/speaking-translations.json';

const speakingTranslations: Record<string, string> = speakingGlosses;
const CONTENT_DIR = path.join(process.cwd(), 'content');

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
  const filePath = path.join(CONTENT_DIR, 'stages', `${padStageId(stageId)}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as StageContentFile;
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
  const dir = path.join(CONTENT_DIR, 'stages');
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter((f) => /^\d{4}\.json$/.test(f)).length;
}

export function loadExamBank(testId: number): ExamBankFile | null {
  if (testCache.has(testId)) {
    return testCache.get(testId)!;
  }
  const filePath = path.join(CONTENT_DIR, 'tests', `${padTestId(testId)}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as ExamBankFile;
    testCache.set(testId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function loadAchievements(): AchievementDef[] {
  if (achievementsCache) return achievementsCache;
  const filePath = path.join(CONTENT_DIR, 'achievements.json');
  if (!fs.existsSync(filePath)) return [];
  achievementsCache = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as AchievementDef[];
  return achievementsCache;
}

export function loadPlacementBank(): PlacementQuestion[] {
  if (placementCache) return placementCache;
  const filePath = path.join(CONTENT_DIR, 'placement-bank.json');
  if (!fs.existsSync(filePath)) return [];
  placementCache = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as PlacementQuestion[];
  return placementCache;
}

export function loadExamRubrics(): Record<string, unknown> {
  if (rubricsCache) return rubricsCache;
  const filePath = path.join(CONTENT_DIR, 'exam-rubrics.json');
  if (!fs.existsSync(filePath)) return {};
  rubricsCache = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, unknown>;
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
  const filePath = path.join(CONTENT_DIR, 'tests', 'blueprints.json');
  if (!fs.existsSync(filePath)) return null;
  blueprintsCache = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as ExamBlueprintsFile;
  return blueprintsCache;
}
