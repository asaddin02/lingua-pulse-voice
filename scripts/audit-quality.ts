/**
 * Honest content quality auditor for LinguaPulse Hybrid.
 * Measures real pedagogical and structural quality metrics and exits non-zero if thresholds fail.
 *
 * Usage:
 *   npx tsx scripts/audit-quality.ts
 *   npx tsx scripts/audit-quality.ts --range=1-80
 */
import fs from 'fs';
import path from 'path';
import { FOCUS_TAXONOMY, inferFocusTag } from '../src/lib/focus-taxonomy';
import { generate500Stages } from '../src/db/seed-curriculum';
import { ExamBankFile, StageContentFile } from '../src/lib/types';

const STAGES_DIR = path.join(process.cwd(), 'content', 'stages');
const TESTS_DIR = path.join(process.cwd(), 'content', 'tests');

// Common names to mask when computing sentence skeletons
const MASK_NAMES = new Set([
  'nadia', 'raka', 'maya', 'liam', 'siti', 'kenji', 'clara', 'budi', 'elena', 'tariq',
  'hana', 'omar', 'dina', 'arif', 'sofia', 'noah', 'putri', 'lucas', 'aisha', 'daniel',
  'yuki', 'grace', 'farhan', 'chloe', 'reza', 'hannah', 'mateo', 'dewi', 'sam', 'zara',
  'anna', 'david', 'sarah', 'john', 'emma', 'alex', 'lisa', 'mark', 'tom', 'ben',
  'maria', 'kevin', 'nina', 'leo', 'mia', 'ryan', 'sara', 'paul', 'kate', 'amy',
]);

export const LOANWORD_WHITELIST = new Set([
  'taxi', 'hotel', 'sofa', 'salad', 'pasta', 'laptop', 'wi-fi', 'wifi', 'yoga', 'menu',
  'latte', 'muffin', 'bus', 'bank', 'radio', 'video', 'email', 'internet', 'camera',
  'pizza', 'burger', 'sushi', 'jeans', 'jacket', 'metro', 'clinic', 'bonus', 'budget',
  'target', 'sprint', 'demo', 'agenda', 'audit', 'memo', 'pilot', 'status', 'format',
  'margin', 'panel', 'forum', 'hotel', 'cafe', 'park', 'studio', 'campus', 'ticket',
  'passport', 'protein', 'vitamin', 'allergies', 'allergy', 'calendar', 'podcast',
  'blog', 'app', 'chat', 'link', 'file', 'folder', 'router', 'server', 'data', 'metric',
  'startup', 'investor', 'mentor', 'coach', 'team', 'project', 'client', 'vendor',
]);

export const PLACEHOLDER_GLOSS_RE =
  /istilah untuk|related to|key .* expression|\bplaceholder\b|\btbd\b/i;

export const MIXED_LANGUAGE_ID_RE =
  /\b(di|ke|dari|tentang|untuk|dengan)\s+(the|a|an)\s+[a-z]+/i;

export const META_SENTENCE_RE =
  /\bused\s+["'“][a-z0-9\s-]+["'”]\s+naturally\s+during\b|\bpractice\s+[a-z]+\s+when\s+they\s+visit\b|\basks\s+about\s+(hello|hi|good morning|goodbye)\b/i;

export const ABSURD_DISTRACTOR_RE =
  /\bnobody\s+(needs|attends|mentioned)\b|\bnever\s+(uses|saw)\b|\bforgot\s+.*\s+after\s+leaving\b|\bcanceled\s+the\b|\babandoned\s+the\b/i;

function normalizeSimple(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeSentenceSkeleton(sentence: string, vocabWords: Set<string>): string {
  const tokens = normalizeSimple(sentence).split(' ').filter(Boolean);
  return tokens
    .map((tok) => {
      if (/^\d+$/.test(tok)) return '<NUM>';
      if (MASK_NAMES.has(tok)) return '<NAME>';
      if (vocabWords.has(tok) && tok.length >= 4) return '<VOCAB>';
      return tok;
    })
    .join(' ');
}

export interface QualityAuditReport {
  stagesScanned: number;
  totalVocabItems: number;
  placeholderGlossCount: number;
  placeholderGlossPct: number;
  placeholderMeaningCount: number;
  distinctFormulas: number;
  stagesWithFocusTag: number;
  stagesMatchingFormula: number;
  lessonStagesPassingDetector: number;
  lessonStagesTotal: number;
  totalCoreSentences: number;
  distinctSkeletons: number;
  skeletonRatioPct: number;
  maxSkeletonRepeat: number;
  topRepeatedSkeleton: string;
  mixedLanguageCount: number;
  metaSentenceCount: number;
  absurdDistractorCount: number;
  stageTypeMixes: Record<string, string>;
  stageTypeMixesDistinct: boolean;
  testsScanned: number;
  distinctMcqsTotal: number;
  distinctSpeakingTotal: number;
  distinctWritingTotal: number;
  maxCrossTestOverlapPct: number;
  stageMaxOptionIndexPct: number;
  examMaxOptionIndexPct: number;
  placementMaxOptionIndexPct: number;
  totalWritingPrompts: number;
  failures: string[];
}

export function runQualityAudit(options?: { stageRange?: [number, number] }): QualityAuditReport {
  const curriculum = generate500Stages();
  const metaById = new Map(curriculum.map((s) => [s.id, s]));

  const stageFiles = fs.existsSync(STAGES_DIR)
    ? fs
        .readdirSync(STAGES_DIR)
        .filter((f) => /^\d{4}\.json$/.test(f))
        .sort()
    : [];

  let stagesScanned = 0;
  let totalVocabItems = 0;
  let placeholderGlossCount = 0;
  let placeholderMeaningCount = 0;
  const formulaSet = new Set<string>();
  let stagesWithFocusTag = 0;
  let stagesMatchingFormula = 0;
  let lessonStagesTotal = 0;
  let lessonStagesPassingDetector = 0;

  let totalCoreSentences = 0;
  const skeletonCounts = new Map<string, number>();
  let mixedLanguageCount = 0;
  let metaSentenceCount = 0;
  let absurdDistractorCount = 0;

  const stageTypeSignatures = new Map<string, Set<string>>();
  const stageOptionIndexCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let stage4OptTotal = 0;

  for (const file of stageFiles) {
    const id = Number(file.slice(0, 4));
    if (options?.stageRange && (id < options.stageRange[0] || id > options.stageRange[1])) {
      continue;
    }

    const data = JSON.parse(fs.readFileSync(path.join(STAGES_DIR, file), 'utf-8')) as StageContentFile & {
      focusTag?: string;
    };
    stagesScanned++;

    const meta = metaById.get(id);
    const expectedTag = data.focusTag || (meta ? inferFocusTag(meta) : 'verb_to_be');
    const tagSpec = FOCUS_TAXONOMY[expectedTag];

    if (data.focusTag && FOCUS_TAXONOMY[data.focusTag]) {
      stagesWithFocusTag++;
    }

    const formula = (data.tips?.grammarFormula || '').trim();
    if (formula) formulaSet.add(formula);
    if (tagSpec && formula === tagSpec.formula) {
      stagesMatchingFormula++;
    }

    // Vocab checks
    const vocabWordSet = new Set<string>();
    for (const v of data.tips?.vocab || []) {
      totalVocabItems++;
      for (const tok of normalizeSimple(v.word).split(' ')) {
        if (tok) vocabWordSet.add(tok);
      }
      const gloss = (v.glossId || '').trim();
      const head = normalizeSimple(v.word);
      const glossNorm = normalizeSimple(gloss);
      if (
        !gloss ||
        PLACEHOLDER_GLOSS_RE.test(gloss) ||
        (glossNorm === head && !LOANWORD_WHITELIST.has(head))
      ) {
        placeholderGlossCount++;
      }
      if (!v.meaningEn || PLACEHOLDER_GLOSS_RE.test(v.meaningEn)) {
        placeholderMeaningCount++;
      }
      if (v.example && META_SENTENCE_RE.test(v.example)) {
        metaSentenceCount++;
      }
    }

    // Track stageType exercise-type mix
    const typeCounts: Record<string, number> = {};
    let detectorHits = 0;

    for (const ex of data.exercises || []) {
      typeCounts[ex.type] = (typeCounts[ex.type] || 0) + 1;

      if (ex.prompt && MIXED_LANGUAGE_ID_RE.test(ex.prompt)) {
        mixedLanguageCount++;
      }
      if (ex.indonesianGloss && MIXED_LANGUAGE_ID_RE.test(ex.indonesianGloss)) {
        mixedLanguageCount++;
      }
      if (ex.targetSentence && META_SENTENCE_RE.test(ex.targetSentence)) {
        metaSentenceCount++;
      }

      if (ex.type === 'match_pairs' && ex.pairs) {
        for (const pair of ex.pairs) {
          if (PLACEHOLDER_GLOSS_RE.test(pair.right)) {
            placeholderMeaningCount++;
          }
        }
      }

      if (ex.options && ex.options.length === 4 && ex.correctOption) {
        const cidx = ex.options.indexOf(ex.correctOption);
        if (cidx >= 0 && cidx < 4) {
          stageOptionIndexCounts[cidx] = (stageOptionIndexCounts[cidx] || 0) + 1;
          stage4OptTotal++;
        }
      }
      if (ex.options) {
        for (const opt of ex.options) {
          if (opt !== ex.correctOption && ABSURD_DISTRACTOR_RE.test(opt)) {
            absurdDistractorCount++;
          }
        }
      }

      // Sentence skeleton & focusTag pattern matching on sentence-level exercises
      if (
        ex.type !== 'match_pairs' &&
        ex.type !== 'minimal_pair_listening' &&
        ex.targetSentence
      ) {
        totalCoreSentences++;
        const skel = computeSentenceSkeleton(ex.targetSentence, vocabWordSet);
        skeletonCounts.set(skel, (skeletonCounts.get(skel) || 0) + 1);

        if (tagSpec && tagSpec.detector.test(ex.targetSentence)) {
          detectorHits++;
        }
      }
    }

    if (data.stageType === 'lesson') {
      lessonStagesTotal++;
      if (detectorHits >= 6) lessonStagesPassingDetector++;
    }

    const sig = Object.entries(typeCounts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    const setForType = stageTypeSignatures.get(data.stageType) || new Set<string>();
    setForType.add(sig);
    stageTypeSignatures.set(data.stageType, setForType);
  }

  let maxSkeletonRepeat = 0;
  let topRepeatedSkeleton = '';
  for (const [skel, cnt] of Array.from(skeletonCounts.entries())) {
    if (cnt > maxSkeletonRepeat) {
      maxSkeletonRepeat = cnt;
      topRepeatedSkeleton = skel;
    }
  }

  const distinctSkeletons = skeletonCounts.size;
  const skeletonRatioPct =
    totalCoreSentences > 0 ? Number(((distinctSkeletons / totalCoreSentences) * 100).toFixed(1)) : 0;
  const placeholderGlossPct =
    totalVocabItems > 0 ? Number(((placeholderGlossCount / totalVocabItems) * 100).toFixed(1)) : 0;

  const stageTypeMixes: Record<string, string> = {};
  const sigValues: string[] = [];
  for (const [st, sigs] of Array.from(stageTypeSignatures.entries())) {
    const first = Array.from(sigs)[0] || '';
    stageTypeMixes[st] = first;
    sigValues.push(first);
  }
  const stageTypeMixesDistinct =
    stageTypeSignatures.size >= 2 && new Set(sigValues).size === stageTypeSignatures.size;

  // Exam banks audit
  const testFiles = fs.existsSync(TESTS_DIR)
    ? fs
        .readdirSync(TESTS_DIR)
        .filter((f) => /^\d{2}\.json$/.test(f))
        .sort()
    : [];

  const allMcqKeys = new Set<string>();
  const allSpeakingKeys = new Set<string>();
  const allWritingKeys = new Set<string>();
  let totalWritingPrompts = 0;
  const examOptionIndexCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let exam4OptTotal = 0;
  const testItemSets: Array<{ code: string; items: Set<string> }> = [];

  for (const file of testFiles) {
    const bank = JSON.parse(fs.readFileSync(path.join(TESTS_DIR, file), 'utf-8')) as ExamBankFile;
    const itemSet = new Set<string>();
    for (const item of [
      ...(bank.listeningItems || []),
      ...(bank.readingItems || []),
      ...(bank.grammarVocabItems || []),
    ]) {
      const key = normalizeSimple(`${item.prompt} ${item.correctOption}`);
      allMcqKeys.add(key);
      itemSet.add(key);
      if (item.options && item.options.length === 4 && item.correctOption) {
        const cidx = item.options.indexOf(item.correctOption);
        if (cidx >= 0 && cidx < 4) {
          examOptionIndexCounts[cidx] = (examOptionIndexCounts[cidx] || 0) + 1;
          exam4OptTotal++;
        }
      }
    }
    for (const sp of bank.speakingPrompts || []) {
      const key = normalizeSimple(sp.prompt);
      allSpeakingKeys.add(key);
      itemSet.add(`spk:${key}`);
    }
    for (const wp of bank.writingPrompts || []) {
      totalWritingPrompts++;
      const key = normalizeSimple(wp.prompt);
      allWritingKeys.add(key);
      itemSet.add(`wrt:${key}`);
    }
    testItemSets.push({ code: bank.code, items: itemSet });
  }

  let maxCrossTestOverlapPct = 0;
  for (let i = 0; i < testItemSets.length; i++) {
    for (let j = i + 1; j < testItemSets.length; j++) {
      const a = testItemSets[i].items;
      const b = testItemSets[j].items;
      if (a.size === 0 || b.size === 0) continue;
      let shared = 0;
      for (const x of Array.from(a)) {
        if (b.has(x)) shared++;
      }
      const pct = Number(((shared / Math.min(a.size, b.size)) * 100).toFixed(1));
      if (pct > maxCrossTestOverlapPct) maxCrossTestOverlapPct = pct;
    }
  }

  const stageMaxOptionIndexPct =
    stage4OptTotal > 0
      ? Number(((Math.max(...Object.values(stageOptionIndexCounts)) / stage4OptTotal) * 100).toFixed(1))
      : 0;
  const examMaxOptionIndexPct =
    exam4OptTotal > 0
      ? Number(((Math.max(...Object.values(examOptionIndexCounts)) / exam4OptTotal) * 100).toFixed(1))
      : 0;

  let placementMaxOptionIndexPct = 0;
  const placementPath = path.join(process.cwd(), 'content', 'placement-bank.json');
  if (fs.existsSync(placementPath)) {
    const pData = JSON.parse(fs.readFileSync(placementPath, 'utf-8'));
    const pItems = Array.isArray(pData) ? pData : pData.items || pData.questions || [];
    const pCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    let pTotal = 0;
    for (const it of pItems) {
      const co = it.correctOption || it.correctAnswer || it.answer;
      if (Array.isArray(it.options) && it.options.length === 4 && co) {
        const cidx = it.options.indexOf(co);
        if (cidx >= 0 && cidx < 4) {
          pCounts[cidx] = (pCounts[cidx] || 0) + 1;
          pTotal++;
        }
      }
    }
    if (pTotal > 0) {
      placementMaxOptionIndexPct = Number(((Math.max(...Object.values(pCounts)) / pTotal) * 100).toFixed(1));
    }
  }

  const failures: string[] = [];
  if (stage4OptTotal >= 20 && stageMaxOptionIndexPct > 35) {
    failures.push(`Stage MCQ answer-index bias: max single option index holds ${stageMaxOptionIndexPct}% > 35%`);
  }
  if (placeholderGlossCount > 0) {
    failures.push(`Placeholder/missing Indonesian glosses: ${placeholderGlossCount} (${placeholderGlossPct}%) > 0%`);
  }
  if (placeholderMeaningCount > 0) {
    failures.push(`Placeholder English definitions: ${placeholderMeaningCount} > 0`);
  }
  if (stagesWithFocusTag < stagesScanned) {
    failures.push(`Stages with valid focusTag: ${stagesWithFocusTag}/${stagesScanned}`);
  }
  if (stagesMatchingFormula < stagesScanned) {
    failures.push(`Stages with focusTag-matched grammarFormula: ${stagesMatchingFormula}/${stagesScanned}`);
  }
  if (lessonStagesPassingDetector < lessonStagesTotal) {
    failures.push(`Lesson stages with >=6 pattern-matching sentences: ${lessonStagesPassingDetector}/${lessonStagesTotal}`);
  }
  if (skeletonRatioPct < 90) {
    failures.push(`Sentence skeleton ratio: ${skeletonRatioPct}% < 90%`);
  }
  if (maxSkeletonRepeat > 2) {
    failures.push(`Max sentence skeleton repeat: ${maxSkeletonRepeat} > 2 ("${topRepeatedSkeleton}")`);
  }
  if (mixedLanguageCount > 0) {
    failures.push(`Mixed-language prompts: ${mixedLanguageCount} > 0`);
  }
  if (metaSentenceCount > 0) {
    failures.push(`Meta sentences ("used X naturally during..."): ${metaSentenceCount} > 0`);
  }
  if (absurdDistractorCount > 0) {
    failures.push(`Trivially absurd distractors: ${absurdDistractorCount} > 0`);
  }
  if (!stageTypeMixesDistinct) {
    failures.push('Exercise-type mixes are identical across stageTypes (lesson / speaking_drill / boss_roleplay)');
  }
  if (!options?.stageRange && testFiles.length > 0) {
    if (allMcqKeys.size < 700) {
      failures.push(`Distinct exam MCQs across all tests: ${allMcqKeys.size} < 700`);
    }
    if (maxCrossTestOverlapPct > 25) {
      failures.push(`Max cross-test item overlap: ${maxCrossTestOverlapPct}% > 25%`);
    }
    if (exam4OptTotal >= 20 && examMaxOptionIndexPct > 35) {
      failures.push(`Exam MCQ answer-index bias: max single option index holds ${examMaxOptionIndexPct}% > 35%`);
    }
    if (placementMaxOptionIndexPct > 35) {
      failures.push(`Placement MCQ answer-index bias: max single option index holds ${placementMaxOptionIndexPct}% > 35%`);
    }
    if (allWritingKeys.size < totalWritingPrompts) {
      failures.push(`Duplicate exam writing prompts: only ${allWritingKeys.size}/${totalWritingPrompts} unique`);
    }
  }

  return {
    stagesScanned,
    totalVocabItems,
    placeholderGlossCount,
    placeholderGlossPct,
    placeholderMeaningCount,
    distinctFormulas: formulaSet.size,
    stagesWithFocusTag,
    stagesMatchingFormula,
    lessonStagesPassingDetector,
    lessonStagesTotal,
    totalCoreSentences,
    distinctSkeletons,
    skeletonRatioPct,
    maxSkeletonRepeat,
    topRepeatedSkeleton,
    mixedLanguageCount,
    metaSentenceCount,
    absurdDistractorCount,
    stageTypeMixes,
    stageTypeMixesDistinct,
    testsScanned: testFiles.length,
    distinctMcqsTotal: allMcqKeys.size,
    distinctSpeakingTotal: allSpeakingKeys.size,
    distinctWritingTotal: allWritingKeys.size,
    maxCrossTestOverlapPct,
    stageMaxOptionIndexPct,
    examMaxOptionIndexPct,
    placementMaxOptionIndexPct,
    totalWritingPrompts,
    failures,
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

  const r = runQualityAudit({ stageRange });
  console.log('=== LinguaPulse Quality Audit Report ===');
  console.log(`Stages scanned:                ${r.stagesScanned}`);
  console.log(`Vocab items scanned:           ${r.totalVocabItems}`);
  console.log(`Placeholder/bad ID glosses:    ${r.placeholderGlossCount} (${r.placeholderGlossPct}%)`);
  console.log(`Placeholder EN definitions:    ${r.placeholderMeaningCount}`);
  console.log(`Distinct grammarFormula:       ${r.distinctFormulas}`);
  console.log(`Stages with valid focusTag:    ${r.stagesWithFocusTag}/${r.stagesScanned}`);
  console.log(`Focus-matched formula:         ${r.stagesMatchingFormula}/${r.stagesScanned}`);
  console.log(`Lesson stages >=6 pattern hit: ${r.lessonStagesPassingDetector}/${r.lessonStagesTotal}`);
  console.log(`Sentence skeleton ratio:       ${r.distinctSkeletons}/${r.totalCoreSentences} (${r.skeletonRatioPct}%)`);
  console.log(`Max skeleton repeat:           ${r.maxSkeletonRepeat} ("${r.topRepeatedSkeleton}")`);
  console.log(`Mixed-language prompts:        ${r.mixedLanguageCount}`);
  console.log(`Meta sentences:                ${r.metaSentenceCount}`);
  console.log(`Absurd distractors:            ${r.absurdDistractorCount}`);
  console.log(`Stage MCQ max index share:     ${r.stageMaxOptionIndexPct}% (<= 35% required)`);
  console.log(`Distinct mixes by stageType:   ${r.stageTypeMixesDistinct ? 'YES' : 'NO'}`);
  for (const [st, mix] of Object.entries(r.stageTypeMixes)) {
    console.log(`  - ${st}: ${mix}`);
  }
  if (stageRange) {
    console.log(`Exam bank checks:              SKIPPED (--range=${stageRange[0]}-${stageRange[1]} stage-only audit)`);
  } else {
    console.log(`Exam tests scanned:            ${r.testsScanned}`);
    console.log(`Distinct exam MCQs total:      ${r.distinctMcqsTotal}`);
    console.log(`Distinct exam speaking total:  ${r.distinctSpeakingTotal}`);
    console.log(`Distinct exam writing total:   ${r.distinctWritingTotal}`);
    console.log(`Max cross-test overlap:        ${r.maxCrossTestOverlapPct}%`);
    console.log(`Exam MCQ max index share:      ${r.examMaxOptionIndexPct}% (<= 35% required)`);
    console.log(`Placement max index share:     ${r.placementMaxOptionIndexPct}% (<= 35% required)`);
    console.log(`Unique writing prompts:        ${r.distinctWritingTotal}/${r.totalWritingPrompts}`);
  }

  if (r.failures.length > 0) {
    console.error(`\nQUALITY AUDIT FAILED (${r.failures.length} threshold failures):`);
    for (const f of r.failures) {
      console.error(`  [FAIL] ${f}`);
    }
    process.exit(1);
  }
  console.log(
    stageRange
      ? `\nSTAGE RANGE ${stageRange[0]}-${stageRange[1]} QUALITY AUDIT PASSED (exam bank checks skipped).`
      : '\nFULL QUALITY AUDIT PASSED.'
  );
}
