/**
 * DEV-TIME ONLY v2 content generator & second-pass answer-key verifier.
 * NEVER imported or executed at app runtime.
 *
 * Generates v2 stage JSON with focusTag, contentStatus: "authored", exact FOCUS_TAXONOMY formula,
 * stageType-specific exercise mixes (lesson / speaking_drill / boss_roleplay), and validates every
 * stage through validateStageObject() before writing to disk.
 *
 * Usage:
 *   GEMINI_API_KEY=... npm run content:generate -- --start=21 --end=80 --batch=5
 *   GEMINI_API_KEY=... npm run content:generate -- --verify-only --start=1 --end=80
 */
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { generate500Stages, StageSeed } from '../src/db/seed-curriculum';
import { FOCUS_TAXONOMY, inferFocusTag } from '../src/lib/focus-taxonomy';
import { loadCefrWordlist, validateStageObject } from './validate-content';
import { StageContentFile } from '../src/lib/types';

const STAGES_DIR = path.join(process.cwd(), 'content', 'stages');
const REVIEW_QUEUE_PATH = path.join(process.cwd(), 'content', 'review-queue.md');
const MODEL = process.env.GEMINI_CONTENT_MODEL || 'gemini-2.5-flash';
const VERIFIER_MODEL = process.env.GEMINI_VERIFIER_MODEL || 'gemini-2.5-flash';

function pad(n: number): string {
  return String(n).padStart(4, '0');
}

function appendReviewQueue(entry: string) {
  if (!fs.existsSync(REVIEW_QUEUE_PATH)) {
    fs.writeFileSync(
      REVIEW_QUEUE_PATH,
      '# Content Review Queue (Second-Pass Verifier Disagreements)\n\n',
      'utf-8'
    );
  }
  fs.appendFileSync(REVIEW_QUEUE_PATH, entry + '\n', 'utf-8');
}

async function generateBatch(ai: GoogleGenAI, batch: StageSeed[]): Promise<StageContentFile[]> {
  const specs = batch.map((s) => {
    const tag = inferFocusTag(s);
    const tax = FOCUS_TAXONOMY[tag];
    return {
      stageId: s.id,
      stageNumber: s.stageNumber,
      unitNumber: s.unitNumber,
      cefrLevel: s.cefrLevel,
      cefrPlus: s.cefrPlus,
      title: s.title,
      stageType: s.stageType,
      focusTag: tag,
      grammarFocus: s.grammarFocus,
      vocabTheme: s.vocabTheme,
      requiredFormula: tax.formula,
    };
  });

  const prompt = `You are a senior CEFR curriculum author. Author original, natural, non-templated JSON content for ${batch.length} English stages.

STRICT RULES:
- Set "contentStatus": "authored" and "focusTag" to the exact focusTag given.
- Set tips.grammarFormula to the EXACT requiredFormula given.
- tips.vocab (6 items): real <=12-word English definition, REAL natural Indonesian gloss (NEVER "istilah untuk..." or headword copy), pos, IPA, natural example sentence (NEVER meta sentences like "X used Y naturally").
- tips.indonesianNote: real Indonesian grammar explanation (not a title restatement).
- Exercise mixes by stageType:
  * lesson (12): 3 word_bank, 2 fill_blank, 1 error_spotter, 1 listen_type, 1 speak_phrase, 2 translation_mcq (1 id_to_en + 1 en_to_id, NO mixed-language Indonesian), 1 match_pairs (real glosses), 1 reorder_dialogue.
  * speaking_drill (12): 6 speak_phrase, 2 minimal_pair_listening (with minimalPair object), 2 listen_type, 2 reorder_dialogue.
  * boss_roleplay (6): 5 dialogue_choice (with scenarioContext, npcLine, 4 plausible options, correctOption) + 1 speak_phrase.
- Every word_bank wordTiles MUST contain every normalized word of targetSentence + 2 plausible distractors.
- Include 2-3 reviewExercises (isReview: true, reviewFromStage < stageId) for stages > 1.

Stages to author:
${JSON.stringify(specs, null, 2)}

Return strict JSON: { "stages": [ ... ] }`;

  const res = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const parsed = JSON.parse(res.text || '{}') as { stages?: StageContentFile[] };
  return parsed.stages ?? [];
}

async function verifyStageAnswerKeys(ai: GoogleGenAI, stage: StageContentFile): Promise<number> {
  const mcqItems = stage.exercises.filter(
    (e) =>
      e.type === 'fill_blank' ||
      e.type === 'error_spotter' ||
      e.type === 'translation_mcq' ||
      e.type === 'minimal_pair_listening' ||
      e.type === 'dialogue_choice'
  );
  if (mcqItems.length === 0) return 0;

  const verifyPrompt = `You are an independent English & Indonesian curriculum auditor.
1. For each MCQ item below, pick the single best option from "options" WITHOUT trusting the author's key.
2. Flag any unnatural Indonesian gloss in "vocab".
Return strict JSON: { "answers": [{ "id": "...", "bestOption": "...", "reason": "..." }], "glossFlags": [{ "word": "...", "issue": "..." }] }

Items: ${JSON.stringify(mcqItems.map((i) => ({ id: i.id, type: i.type, prompt: i.prompt, npcLine: i.npcLine, flawedSentence: i.flawedSentence, options: i.options })))}
Vocab: ${JSON.stringify(stage.tips.vocab.map((v) => ({ word: v.word, glossId: v.glossId })))}`;

  const res = await ai.models.generateContent({
    model: VERIFIER_MODEL,
    contents: verifyPrompt,
    config: { responseMimeType: 'application/json' },
  });

  const parsed = JSON.parse(res.text || '{}') as {
    answers?: Array<{ id: string; bestOption: string; reason: string }>;
    glossFlags?: Array<{ word: string; issue: string }>;
  };

  let flags = 0;
  for (const ans of parsed.answers ?? []) {
    const orig = mcqItems.find((m) => m.id === ans.id);
    if (!orig) continue;
    if (ans.bestOption.trim().toLowerCase() !== (orig.correctOption || '').trim().toLowerCase()) {
      flags++;
      appendReviewQueue(
        `- **Stage ${pad(stage.stageId)} / ${orig.id}** (${orig.type}): Author \`${orig.correctOption}\` vs Verifier \`${ans.bestOption}\` — ${ans.reason}`
      );
    }
  }
  for (const gf of parsed.glossFlags ?? []) {
    flags++;
    appendReviewQueue(`- **Stage ${pad(stage.stageId)} / vocab "${gf.word}"**: ${gf.issue}`);
  }
  return flags;
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is required to run dev-time content generation.');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const getNum = (flag: string, def: number) => {
    const found = args.find((a) => a.startsWith(`${flag}=`));
    return found ? Number(found.split('=')[1]) : def;
  };
  const start = getNum('--start', 1);
  const end = getNum('--end', 500);
  const batchSize = Math.min(5, Math.max(1, getNum('--batch', 5)));
  const verifyOnly = args.includes('--verify-only');
  const overwriteDrafts = !args.includes('--skip-existing');

  fs.mkdirSync(STAGES_DIR, { recursive: true });
  const ai = new GoogleGenAI({ apiKey });
  const wordlist = loadCefrWordlist();
  const allStages = generate500Stages().filter((s) => s.id >= start && s.id <= end);

  if (verifyOnly) {
    let totalFlags = 0;
    for (const s of allStages) {
      const filePath = path.join(STAGES_DIR, `${pad(s.id)}.json`);
      if (!fs.existsSync(filePath)) continue;
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as StageContentFile;
      if (content.contentStatus !== 'authored') continue;
      const d = await verifyStageAnswerKeys(ai, content);
      totalFlags += d;
      console.log(`Verified stage ${pad(s.id)}: ${d} flags`);
    }
    console.log(`Verification complete. Total items logged to review-queue.md: ${totalFlags}`);
    return;
  }

  const pending = allStages.filter((s) => {
    const filePath = path.join(STAGES_DIR, `${pad(s.id)}.json`);
    if (!fs.existsSync(filePath)) return true;
    if (!overwriteDrafts) return false;
    try {
      const existing = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as StageContentFile;
      return existing.contentStatus !== 'authored';
    } catch {
      return true;
    }
  });

  console.log(`v2 Resumable Generator: ${pending.length} un-authored stages in ${start}-${end} (batch ${batchSize}).`);

  for (let i = 0; i < pending.length; i += batchSize) {
    const batch = pending.slice(i, i + batchSize);
    console.log(`Authoring stages ${batch.map((b) => pad(b.id)).join(', ')}...`);
    const generated = await generateBatch(ai, batch);
    for (const item of generated) {
      item.contentStatus = 'authored';
      const errs = validateStageObject(item, `${pad(item.stageId)}.json`, wordlist);
      if (errs.length > 0) {
        console.warn(`  [REJECTED by Validator v2] Stage ${pad(item.stageId)}:`, errs.slice(0, 3));
        appendReviewQueue(`- **Stage ${pad(item.stageId)}** failed Validator v2 on generation: ${errs[0]}`);
        continue;
      }
      const outPath = path.join(STAGES_DIR, `${pad(item.stageId)}.json`);
      fs.writeFileSync(outPath, JSON.stringify(item, null, 2) + '\n', 'utf-8');
      const d = await verifyStageAnswerKeys(ai, item);
      console.log(`  Wrote ${outPath} (Validator v2 PASS, verifier flags: ${d})`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
