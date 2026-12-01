import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { generate500Stages } from '../src/db/seed-curriculum';
import { STANDARDIZED_TESTS_36 } from '../src/db/seed-tests';
import { FOCUS_TAXONOMY } from '../src/lib/focus-taxonomy';
import {
  ABSURD_DISTRACTOR_RE,
  computeSentenceSkeleton,
  LOANWORD_WHITELIST,
  META_SENTENCE_RE,
  MIXED_LANGUAGE_ID_RE,
  PLACEHOLDER_GLOSS_RE,
} from './audit-quality';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const STAGES_DIR = path.join(CONTENT_DIR, 'stages');
const TESTS_DIR = path.join(CONTENT_DIR, 'tests');
const WORDLISTS_DIR = path.join(CONTENT_DIR, 'wordlists');

const CEFR_RANK: Record<string, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

const CEFR_WORD_BOUNDS: Record<string, { min: number; max: number }> = {
  A1: { min: 2, max: 16 },
  A2: { min: 3, max: 20 },
  B1: { min: 4, max: 26 },
  B2: { min: 5, max: 32 },
  C1: { min: 5, max: 38 },
  C2: { min: 5, max: 44 },
};

const MatchPairSchema = z.object({
  left: z.string().min(1),
  right: z.string().min(1),
});

const DialogueLineSchema = z.object({
  speaker: z.string().min(1),
  text: z.string().min(1),
});

export const StageExerciseSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'word_bank',
    'listen_type',
    'speak_phrase',
    'fill_blank',
    'match_pairs',
    'error_spotter',
    'translation_mcq',
    'reorder_dialogue',
    'minimal_pair_listening',
    'dialogue_choice',
  ]),
  prompt: z.string().min(3),
  targetSentence: z.string().min(1),
  hint: z.string().optional(),
  wordTiles: z.array(z.string().min(1)).optional(),
  options: z.array(z.string().min(1)).optional(),
  correctOption: z.string().optional(),
  pairs: z.array(MatchPairSchema).optional(),
  flawedSentence: z.string().optional(),
  dialogueLines: z.array(DialogueLineSchema).optional(),
  correctOrder: z.array(z.string().min(1)).optional(),
  minimalPair: z
    .object({
      targetWord: z.string().min(1),
      contrastWord: z.string().min(1),
      targetIpa: z.string().min(1),
      contrastIpa: z.string().min(1),
      phonemeContrast: z.string().min(1),
    })
    .optional(),
  translationDirection: z.enum(['id_to_en', 'en_to_id']).optional(),
  indonesianGloss: z.string().optional(),
  scenarioContext: z.string().optional(),
  npcLine: z.string().optional(),
  explanation: z.string().min(5),
  phoneticTip: z.string().optional(),
  isReview: z.boolean().optional(),
  reviewFromStage: z.number().int().positive().optional(),
});

export const StageContentSchema = z.object({
  stageId: z.number().int().min(1).max(500),
  stageNumber: z.number().int().min(1).max(500),
  unitNumber: z.number().int().min(1).max(6),
  cefrLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  cefrPlus: z.enum([
    'A1', 'A1+', 'A2', 'A2+', 'B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2', 'C2+',
  ]),
  title: z.string().min(2),
  focusTag: z.string().min(2),
  grammarFocus: z.string().min(2),
  vocabTheme: z.string().min(2),
  stageType: z.enum(['lesson', 'speaking_drill', 'boss_roleplay']),
  tips: z.object({
    grammarTitle: z.string().min(2),
    grammarSummary: z.string().min(10),
    grammarFormula: z.string().min(3),
    grammarExamples: z.array(z.string().min(3)).min(2),
    indonesianNote: z.string().min(10),
    vocab: z
      .array(
        z.object({
          word: z.string().min(1),
          pos: z.string().min(1).optional(),
          ipa: z.string().optional(),
          meaningEn: z.string().min(2),
          glossId: z.string().min(1),
          example: z.string().min(3),
        })
      )
      .min(5)
      .max(10),
  }),
  exercises: z.array(StageExerciseSchema).min(5).max(14),
  reviewExercises: z.array(StageExerciseSchema).min(0).max(4),
});

const ExamMcqItemSchema = z.object({
  id: z.string().min(1),
  section: z.enum(['listening', 'reading', 'grammar_vocab']),
  partLabel: z.string().min(2),
  prompt: z.string().min(5),
  scriptOrPassage: z.string().optional(),
  options: z.array(z.string().min(1)).min(3).max(5),
  correctOption: z.string().min(1),
  explanation: z.string().min(5),
});

const ExamBankSchema = z.object({
  testId: z.number().int().min(1).max(36),
  code: z.string().min(2),
  title: z.string().min(4),
  category: z.string().min(2),
  scoringScale: z.string().min(2),
  disclaimer: z.string().min(10),
  simplifiedFormatNote: z.string().optional(),
  listeningItems: z.array(ExamMcqItemSchema),
  readingItems: z.array(ExamMcqItemSchema),
  grammarVocabItems: z.array(ExamMcqItemSchema),
  speakingPrompts: z.array(
    z.object({
      id: z.string().min(1),
      partLabel: z.string().min(2),
      prompt: z.string().min(8),
      bulletPoints: z.array(z.string()).optional(),
      prepSeconds: z.number().int().min(0),
      speakSeconds: z.number().int().min(15),
    })
  ),
  writingPrompts: z.array(
    z.object({
      id: z.string().min(1),
      partLabel: z.string().min(2),
      prompt: z.string().min(8),
      contextText: z.string().optional(),
      minWords: z.number().int().min(40),
      recommendedMinutes: z.number().int().min(5),
    })
  ),
});

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function normalizeSentence(text: string): string {
  return normalizeTokens(text).join(' ');
}

function stemBasic(word: string): string {
  const w = word.toLowerCase().replace(/^'+|'+$/g, '');
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) return w.slice(0, -1);
  return w;
}

export function loadCefrWordlist(): Map<string, number> {
  const map = new Map<string, number>();
  const files = [
    path.join(WORDLISTS_DIR, 'cefrj-vocabulary-profile-1.5.csv'),
    path.join(WORDLISTS_DIR, 'octanove-vocabulary-profile-c1c2-1.0.csv'),
  ];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(',');
      if (parts.length < 3) continue;
      const rawHead = parts[0].trim().toLowerCase();
      const cefr = parts[2].trim().toUpperCase();
      const rank = CEFR_RANK[cefr];
      if (!rank) continue;
      for (const variant of rawHead.split('/')) {
        const clean = variant.replace(/[^a-z']/g, '').trim();
        if (!clean) continue;
        const prev = map.get(clean);
        if (!prev || rank < prev) map.set(clean, rank);
        const stemmed = stemBasic(clean);
        const prevStem = map.get(stemmed);
        if (!prevStem || rank < prevStem) map.set(stemmed, rank);
      }
    }
  }
  return map;
}

/**
 * Pure single-stage validator v2 — used both by CLI and by unit tests with known-bad fixtures.
 */
export function validateStageObject(
  raw: unknown,
  label: string,
  wordlist?: Map<string, number>
): string[] {
  const errors: string[] = [];
  const parsed = StageContentSchema.safeParse(raw);
  if (!parsed.success) {
    errors.push(
      `${label}: schema error -> ${parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
    return errors;
  }

  const data = parsed.data;
  const tagSpec = FOCUS_TAXONOMY[data.focusTag];
  if (!tagSpec) {
    errors.push(`${label}: unknown focusTag "${data.focusTag}"`);
  } else if (data.tips.grammarFormula.trim() !== tagSpec.formula) {
    errors.push(
      `${label}: grammarFormula "${data.tips.grammarFormula}" does not match focusTag "${data.focusTag}" formula "${tagSpec.formula}"`
    );
  }

  // Validate vocab definitions, real Indonesian glosses, and non-meta examples
  const stageTopicWords = new Set<string>([
    ...normalizeTokens(data.vocabTheme),
    ...normalizeTokens(data.title),
  ]);
  for (const v of data.tips.vocab) {
    for (const tok of normalizeTokens(v.word)) stageTopicWords.add(tok);
    const headNorm = normalizeSentence(v.word);
    const glossNorm = normalizeSentence(v.glossId);

    if (PLACEHOLDER_GLOSS_RE.test(v.glossId)) {
      errors.push(`${label}: placeholder Indonesian gloss "${v.glossId}" for "${v.word}"`);
    }
    if (glossNorm === headNorm && !LOANWORD_WHITELIST.has(headNorm)) {
      errors.push(`${label}: glossId equals headword "${v.word}" (not in loanword whitelist)`);
    }
    if (PLACEHOLDER_GLOSS_RE.test(v.meaningEn)) {
      errors.push(`${label}: placeholder English definition "${v.meaningEn}" for "${v.word}"`);
    }
    if (v.meaningEn.trim().split(/\s+/).length > 15) {
      errors.push(`${label}: meaningEn too long (>15 words) for "${v.word}"`);
    }
    if (META_SENTENCE_RE.test(v.example)) {
      errors.push(`${label}: meta example sentence detected for "${v.word}": "${v.example}"`);
    }
  }

  // Stage-type exercise mix requirements
  const typeCounts: Record<string, number> = {};
  for (const ex of data.exercises) {
    typeCounts[ex.type] = (typeCounts[ex.type] || 0) + 1;
  }

  if (data.stageType === 'lesson') {
    if (data.exercises.length < 10) {
      errors.push(`${label}: lesson stage requires >= 10 exercises (found ${data.exercises.length})`);
    }
    if ((typeCounts.word_bank || 0) < 2 || (typeCounts.fill_blank || 0) < 2) {
      errors.push(`${label}: lesson stage must include >=2 word_bank and >=2 fill_blank`);
    }
  } else if (data.stageType === 'speaking_drill') {
    if ((typeCounts.speak_phrase || 0) < 6) {
      errors.push(`${label}: speaking_drill stage requires >= 6 speak_phrase items (found ${typeCounts.speak_phrase || 0})`);
    }
    if ((typeCounts.minimal_pair_listening || 0) < 2) {
      errors.push(`${label}: speaking_drill stage requires >= 2 minimal_pair_listening items`);
    }
  } else if (data.stageType === 'boss_roleplay') {
    if ((typeCounts.dialogue_choice || 0) < 5) {
      errors.push(`${label}: boss_roleplay stage requires >= 5 dialogue_choice turns (found ${typeCounts.dialogue_choice || 0})`);
    }
  }

  const bounds = CEFR_WORD_BOUNDS[data.cefrLevel];
  const maxAllowedCefrRank = Math.min(6, CEFR_RANK[data.cefrLevel] + 2);
  let patternHits = 0;

  for (const ex of data.exercises) {
    const ref = `${label}:${ex.id}`;

    // Mixed-language prompt check
    if (MIXED_LANGUAGE_ID_RE.test(ex.prompt) || (ex.indonesianGloss && MIXED_LANGUAGE_ID_RE.test(ex.indonesianGloss))) {
      errors.push(`${ref}: mixed-language prompt detected ("${ex.prompt}")`);
    }

    // Meta sentence check
    if (META_SENTENCE_RE.test(ex.targetSentence)) {
      errors.push(`${ref}: meta sentence detected ("${ex.targetSentence}")`);
    }

    // Absurd distractors check
    if (ex.options) {
      for (const opt of ex.options) {
        if (opt !== ex.correctOption && ABSURD_DISTRACTOR_RE.test(opt)) {
          errors.push(`${ref}: trivially absurd distractor ("${opt}")`);
        }
      }
    }

    // MCQ option containment
    if (
      ex.type === 'fill_blank' ||
      ex.type === 'error_spotter' ||
      ex.type === 'translation_mcq' ||
      ex.type === 'minimal_pair_listening' ||
      ex.type === 'dialogue_choice'
    ) {
      if (!ex.options || ex.options.length < 2) {
        errors.push(`${ref}: missing options array for ${ex.type}`);
      } else if (!ex.correctOption || !ex.options.includes(ex.correctOption)) {
        errors.push(`${ref}: correctOption "${ex.correctOption}" not in options`);
      }
    }

    // word_bank tile containment
    if (ex.type === 'word_bank') {
      const targetWords = normalizeTokens(ex.targetSentence);
      const tileWords = (ex.wordTiles ?? []).map((t) => normalizeSentence(t)).filter(Boolean);
      if (tileWords.length <= targetWords.length) {
        errors.push(`${ref}: wordTiles must include all target words plus distractors`);
      } else {
        const counts = new Map<string, number>();
        for (const t of tileWords) counts.set(t, (counts.get(t) ?? 0) + 1);
        for (const tw of targetWords) {
          const c = counts.get(tw) ?? 0;
          if (c <= 0) {
            errors.push(`${ref}: wordTiles missing target word "${tw}"`);
            break;
          }
          counts.set(tw, c - 1);
        }
      }
    }

    // match_pairs real glosses
    if (ex.type === 'match_pairs') {
      if (!ex.pairs || ex.pairs.length < 3) {
        errors.push(`${ref}: match_pairs requires >= 3 pairs`);
      } else {
        for (const p of ex.pairs) {
          if (PLACEHOLDER_GLOSS_RE.test(p.right)) {
            errors.push(`${ref}: placeholder gloss in match_pairs ("${p.right}")`);
          }
          if (normalizeSentence(p.left) === normalizeSentence(p.right) && !LOANWORD_WHITELIST.has(normalizeSentence(p.left))) {
            errors.push(`${ref}: match_pairs maps word to itself ("${p.left}")`);
          }
        }
      }
    }

    // reorder_dialogue check
    if (ex.type === 'reorder_dialogue') {
      if (!ex.dialogueLines || !ex.correctOrder || ex.dialogueLines.length < 3 || ex.dialogueLines.length !== ex.correctOrder.length) {
        errors.push(`${ref}: reorder_dialogue requires >=3 dialogueLines matching correctOrder`);
      }
    }

    // Pattern match check
    if (tagSpec && ex.type !== 'match_pairs' && ex.type !== 'minimal_pair_listening') {
      if (tagSpec.detector.test(ex.targetSentence)) {
        patternHits++;
      }
    }

    // CEFR length bounds
    const tokens = normalizeTokens(ex.targetSentence);
    if (ex.type === 'reorder_dialogue' && ex.dialogueLines) {
      for (const dl of ex.dialogueLines) {
        const dTok = normalizeTokens(dl.text);
        if (dTok.length < bounds.min || dTok.length > bounds.max) {
          errors.push(`${ref}: dialogue turn length ${dTok.length} outside ${data.cefrLevel} bounds [${bounds.min}, ${bounds.max}]`);
        }
      }
    } else if (
      ex.type !== 'minimal_pair_listening' &&
      ex.type !== 'match_pairs' &&
      ex.type !== 'translation_mcq'
    ) {
      if (tokens.length < bounds.min || tokens.length > bounds.max) {
        errors.push(`${ref}: sentence length ${tokens.length} outside ${data.cefrLevel} bounds [${bounds.min}, ${bounds.max}]`);
      }
    }

    // Out-of-level vocabulary check
    if (wordlist && wordlist.size > 0 && ex.type !== 'translation_mcq' && ex.type !== 'minimal_pair_listening') {
      let outCount = 0;
      const flagged: string[] = [];
      for (const tok of tokens) {
        if (tok.length <= 2 || /^\d+$/.test(tok) || stageTopicWords.has(tok)) continue;
        const rank = wordlist.get(tok) ?? wordlist.get(stemBasic(tok));
        if (rank && rank > maxAllowedCefrRank) {
          outCount++;
          flagged.push(`${tok}(rank ${rank})`);
        }
      }
      if (outCount >= 2) {
        errors.push(`${ref}: out-of-level vocabulary for ${data.cefrLevel}: ${flagged.join(', ')}`);
      }
    }
  }

  if (tagSpec) {
    const minHits = data.stageType === 'lesson' ? 6 : data.stageType === 'speaking_drill' ? 5 : 4;
    if (patternHits < minHits) {
      errors.push(
        `${label}: only ${patternHits} target sentences match focusTag "${data.focusTag}" (minimum ${minHits} required for ${data.stageType})`
      );
    }
  }

  // Review items check
  if (data.stageId > 1 && data.reviewExercises.length < 2) {
    errors.push(`${label}: stage > 1 requires 2-3 reviewExercises (found ${data.reviewExercises.length})`);
  }
  for (const rev of data.reviewExercises) {
    if (!rev.isReview || !rev.reviewFromStage || rev.reviewFromStage >= data.stageId) {
      errors.push(`${label}:${rev.id}: reviewExercise must have isReview=true and reviewFromStage < ${data.stageId}`);
    }
  }

  return errors;
}

export interface ValidationReport {
  stagesChecked: number;
  exercisesTotal: number;
  testsChecked: number;
  errors: string[];
  warnings: string[];
  wordlistSize: number;
}

export function runContentValidation(options?: {
  stageRange?: [number, number];
  requireAll500?: boolean;
  requireAll36Tests?: boolean;
}): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const wordlist = loadCefrWordlist();

  if (wordlist.size === 0) {
    errors.push('Missing CEFR-J + Octanove wordlist in content/wordlists/.');
  }

  const curriculum = generate500Stages();
  const stageMetaById = new Map(curriculum.map((s) => [s.id, s]));

  const stageFiles = fs.existsSync(STAGES_DIR)
    ? fs
        .readdirSync(STAGES_DIR)
        .filter((f) => /^\d{4}\.json$/.test(f))
        .sort()
    : [];

  if (options?.requireAll500 && stageFiles.length < 500) {
    errors.push(`Expected 500 stage files, found ${stageFiles.length}.`);
  }

  const seenExact = new Map<string, string>();
  const skeletonCounts = new Map<string, number>();
  let totalCoreSentences = 0;
  let stagesChecked = 0;
  let exercisesTotal = 0;

  for (const file of stageFiles) {
    const stageId = Number(file.slice(0, 4));
    if (options?.stageRange && (stageId < options.stageRange[0] || stageId > options.stageRange[1])) {
      continue;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(STAGES_DIR, file), 'utf-8'));
    } catch (e) {
      errors.push(`${file}: invalid JSON (${String(e)})`);
      continue;
    }

    const stageErrs = validateStageObject(raw, file, wordlist);
    errors.push(...stageErrs);

    const parsed = StageContentSchema.safeParse(raw);
    if (!parsed.success) continue;

    const data = parsed.data;
    stagesChecked++;
    exercisesTotal += data.exercises.length + data.reviewExercises.length;

    const meta = stageMetaById.get(stageId);
    if (meta && data.cefrPlus !== meta.cefrPlus) {
      errors.push(`${file}: cefrPlus mismatch ("${data.cefrPlus}" vs "${meta.cefrPlus}")`);
    }

    const vocabWords = new Set<string>(
      data.tips.vocab.flatMap((v) => normalizeTokens(v.word))
    );

    for (const ex of data.exercises) {
      if (ex.type === 'match_pairs' || ex.type === 'minimal_pair_listening') continue;
      const norm = normalizeSentence(ex.targetSentence);
      if (norm.split(' ').length >= 4) {
        const prev = seenExact.get(norm);
        if (prev && !prev.startsWith(`${file}:`)) {
          errors.push(`${file}:${ex.id}: duplicate sentence across stages (matches ${prev})`);
        } else {
          seenExact.set(norm, `${file}:${ex.id}`);
        }
      }
      totalCoreSentences++;
      const skel = computeSentenceSkeleton(ex.targetSentence, vocabWords);
      skeletonCounts.set(skel, (skeletonCounts.get(skel) || 0) + 1);
    }
  }

  // Bank-wide skeleton ratio & max repeat check (when checking >= 3 stages)
  if (stagesChecked >= 3 && totalCoreSentences > 0) {
    const ratio = (skeletonCounts.size / totalCoreSentences) * 100;
    if (ratio < 90) {
      errors.push(`Bank-wide sentence skeleton ratio ${ratio.toFixed(1)}% < 90%`);
    }
    for (const [skel, cnt] of Array.from(skeletonCounts.entries())) {
      if (cnt > 2) {
        errors.push(`Sentence skeleton repeated ${cnt} times (> 2): "${skel}"`);
        break;
      }
    }
  }

  // Validate exam banks
  const testFiles = fs.existsSync(TESTS_DIR)
    ? fs
        .readdirSync(TESTS_DIR)
        .filter((f) => /^\d{2}\.json$/.test(f))
        .sort()
    : [];

  let testsChecked = 0;
  for (const file of testFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(TESTS_DIR, file), 'utf-8'));
    const parsed = ExamBankSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`tests/${file}: schema error`);
      continue;
    }
    testsChecked++;
    for (const item of [
      ...parsed.data.listeningItems,
      ...parsed.data.readingItems,
      ...parsed.data.grammarVocabItems,
    ]) {
      if (!item.options.includes(item.correctOption)) {
        errors.push(`tests/${file}:${item.id}: correctOption not in options`);
      }
    }
  }

  for (const t of STANDARDIZED_TESTS_36) {
    if (/\bofficial\b/i.test(t.title)) {
      errors.push(`seed-tests.ts:${t.code}: title contains "official" wording`);
    }
  }

  return {
    stagesChecked,
    exercisesTotal,
    testsChecked,
    errors,
    warnings,
    wordlistSize: wordlist.size,
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const rangeArg = args.find((a) => a.startsWith('--range='));
  let stageRange: [number, number] | undefined;
  if (rangeArg) {
    const [a, b] = rangeArg.replace('--range=', '').split('-').map(Number);
    if (a && b) stageRange = [a, b];
  }
  const strictAll = args.includes('--strict-all');

  const report = runContentValidation({
    stageRange,
    requireAll500: strictAll,
    requireAll36Tests: strictAll,
  });

  console.log('=== LinguaPulse Validator v2 Report ===');
  console.log(`CEFR-J + Octanove Wordlist entries: ${report.wordlistSize}`);
  console.log(`Stages validated: ${report.stagesChecked}`);
  console.log(`Total exercises validated: ${report.exercisesTotal}`);
  console.log(`Exam banks validated: ${report.testsChecked}`);
  console.log(`Errors: ${report.errors.length}`);

  if (report.errors.length > 0) {
    console.error('\nFirst 25 errors:');
    for (const err of report.errors.slice(0, 25)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log('Validator v2 PASSED with 0 errors.');
}
