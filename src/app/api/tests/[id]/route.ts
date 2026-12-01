export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  bumpQuestProgress,
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getRequestTimezone,
} from '@/db';
import { testCatalog, testAttempts, CefrPlusLevel } from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';
import {
  createGeminiClient,
  GEMINI_MODEL,
  isMissingKeyError,
  missingApiKeyResponse,
  resolveApiKey,
} from '@/lib/gemini';
import { Type } from '@google/genai';
import { ExamScoreReport, ExamTask } from '@/lib/types';
import { loadExamBank, loadExamBlueprints, loadExamRubrics } from '@/lib/content-loader';

function pctToCefr(pct: number): CefrPlusLevel {
  if (pct >= 92) return 'C2';
  if (pct >= 84) return 'C1+';
  if (pct >= 76) return 'C1';
  if (pct >= 68) return 'B2+';
  if (pct >= 58) return 'B2';
  if (pct >= 48) return 'B1+';
  if (pct >= 38) return 'B1';
  if (pct >= 28) return 'A2+';
  if (pct >= 18) return 'A2';
  return 'A1';
}

function pctToIeltsRange(pct: number): { band: number; label: string } {
  const raw = Math.max(4.0, Math.min(8.5, Math.round((4.0 + (pct / 100) * 4.5) * 2) / 2));
  const low = Math.max(3.5, raw - 0.5);
  const high = Math.min(9.0, raw + 0.5);
  return {
    band: raw,
    label: `Band ${low.toFixed(1)}–${high.toFixed(1)} (Estimated - not an official score)`,
  };
}

function pctToToeflRange(pct: number): { score: number; label: string } {
  const raw = Math.max(8, Math.min(28, Math.round(8 + (pct / 100) * 20)));
  const low = Math.max(0, raw - 2);
  const high = Math.min(30, raw + 2);
  return {
    score: raw,
    label: `${low}–${high} / 30 (Estimated - not an official score)`,
  };
}

function buildDeterministicTasksFromBank(testId: number, form = 'A'): {
  tasks: ExamTask[];
  disclaimer: string;
  simplifiedFormatNote?: string;
} | null {
  const bank = loadExamBank(testId);
  if (!bank) return null;
  const blueprints = loadExamBlueprints();
  const bp = blueprints?.tests.find((t) => t.testId === testId);
  const allowedSections = new Set(
    bp?.sections ?? ['listening', 'reading', 'grammar_vocab', 'speaking', 'writing']
  );
  const formOffset = form === 'B' ? 1 : form === 'C' ? 2 : 0;
  const rotate = <T,>(arr: T[], count: number): T[] => {
    if (arr.length === 0) return [];
    const shifted = [...arr.slice(formOffset % arr.length), ...arr.slice(0, formOffset % arr.length)];
    return shifted.slice(0, count);
  };

  const tasks: ExamTask[] = [];
  if (allowedSections.has('listening')) for (const item of rotate(bank.listeningItems, 4)) {
    tasks.push({
      id: item.id,
      partLabel: item.partLabel,
      taskType: 'mcq',
      section: 'listening',
      prompt: item.prompt,
      scriptOrPassage: item.scriptOrPassage,
      options: item.options,
      correctOption: item.correctOption,
      explanation: item.explanation,
    });
  }
  if (allowedSections.has('reading')) for (const item of rotate(bank.readingItems, 4)) {
    tasks.push({
      id: item.id,
      partLabel: item.partLabel,
      taskType: 'mcq',
      section: 'reading',
      prompt: item.prompt,
      scriptOrPassage: item.scriptOrPassage,
      options: item.options,
      correctOption: item.correctOption,
      explanation: item.explanation,
    });
  }
  if (allowedSections.has('grammar_vocab')) for (const item of rotate(bank.grammarVocabItems, 4)) {
    tasks.push({
      id: item.id,
      partLabel: item.partLabel,
      taskType: 'mcq',
      section: 'grammar_vocab',
      prompt: item.prompt,
      scriptOrPassage: item.scriptOrPassage,
      options: item.options,
      correctOption: item.correctOption,
      explanation: item.explanation,
    });
  }

  // Include 1 speaking prompt and 1 writing prompt (optional AI rubric grading)
  if (allowedSections.has('speaking') && bank.speakingPrompts.length > 0) {
    const sp = bank.speakingPrompts[formOffset % bank.speakingPrompts.length];
    tasks.push({
      id: sp.id,
      partLabel: sp.partLabel,
      taskType: 'speaking',
      section: 'speaking',
      prompt: sp.prompt,
      bulletPoints: sp.bulletPoints,
      prepSeconds: sp.prepSeconds,
      speakSeconds: sp.speakSeconds,
    });
  }
  if (allowedSections.has('writing') && bank.writingPrompts.length > 0) {
    const wp = bank.writingPrompts[formOffset % bank.writingPrompts.length];
    tasks.push({
      id: wp.id,
      partLabel: wp.partLabel,
      taskType: 'writing',
      section: 'writing',
      prompt: wp.prompt,
      contextText: wp.contextText,
      minWords: wp.minWords,
    });
  }

  return {
    tasks,
    disclaimer: bank.disclaimer,
    simplifiedFormatNote: bank.simplifiedFormatNote,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const testId = Number(params.id);
    if (Number.isNaN(testId) || testId < 1 || testId > 36) {
      return NextResponse.json({ error: 'Invalid test ID' }, { status: 400 });
    }

    const test = db.select().from(testCatalog).where(eq(testCatalog.id, testId)).get();
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const attempts = db
      .select()
      .from(testAttempts)
      .where(and(eq(testAttempts.testId, testId), eq(testAttempts.profileId, profileId)))
      .orderBy(desc(testAttempts.id))
      .limit(10)
      .all();

    const form = req.nextUrl.searchParams.get('form') || 'A';
    const bank = loadExamBank(testId);
    const blueprints = loadExamBlueprints();
    const bp = blueprints?.tests.find((t) => t.testId === testId);
    const built = buildDeterministicTasksFromBank(testId, form);

    return NextResponse.json({
      test: {
        ...test,
        targetSkills: JSON.parse(test.targetSkillsJson) as string[],
      },
      attempts,
      tasks: built?.tasks ?? [],
      bankMeta: bank
        ? {
            disclaimer: bank.disclaimer,
            simplifiedFormatNote: bank.simplifiedFormatNote,
            listeningCount: bank.listeningItems.length,
            readingCount: bank.readingItems.length,
            grammarVocabCount: bank.grammarVocabItems.length,
            speakingCount: bank.speakingPrompts.length,
            writingCount: bank.writingPrompts.length,
            speakingPrompts: bank.speakingPrompts,
            writingPrompts: bank.writingPrompts,
            sections: bp?.sections ?? ['listening', 'reading', 'grammar_vocab', 'speaking', 'writing'],
            activeForm: form,
            forms: bp?.forms ?? ['A', 'B', 'C'],
            scoreConversionTable: blueprints?.scoreConversionTable ?? [],
          }
        : null,
    });
  } catch (error) {
    console.error('GET /api/tests/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load test' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const testId = Number(params.id);
    const test = db.select().from(testCatalog).where(eq(testCatalog.id, testId)).get();
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const body = await req.json();
    const action = String(body.action || 'generate');
    const headerKey = req.headers.get('x-gemini-api-key');

    // Action 1: Load static bank tasks (zero AI, works offline)
    if (action === 'generate') {
      const built = buildDeterministicTasksFromBank(testId);
      if (!built) {
        return NextResponse.json(
          { error: 'Static exam bank not found for this test.' },
          { status: 404 }
        );
      }
      return NextResponse.json({
        tasks: built.tasks,
        disclaimer: built.disclaimer,
        simplifiedFormatNote: built.simplifiedFormatNote,
        source: 'static',
      });
    }

    // Action 2: Deterministic MCQ grading (+ optional AI rubric grading for open writing/speaking)
    if (action === 'grade' || action === 'grade_ai_open') {
      const tasks = (body.tasks || []) as ExamTask[];
      const responses = (body.responses || {}) as Record<
        string,
        { text?: string; selectedOption?: string; audioBase64?: string; audioMimeType?: string }
      >;
      const requestAiOpenGrading = Boolean(body.gradeOpenWithAi) || action === 'grade_ai_open';

      const mcqTasks = tasks.filter((t) => t.taskType === 'mcq');
      let mcqCorrect = 0;
      const perTaskFeedback: ExamScoreReport['per_task_feedback'] = [];

      for (const task of mcqTasks) {
        const userAns = (responses[task.id]?.selectedOption || '').trim();
        const expected = (task.correctOption || '').trim();
        const isCorrect =
          expected.length > 0 && userAns.toLowerCase() === expected.toLowerCase();
        if (isCorrect) mcqCorrect++;

        perTaskFeedback.push({
          taskId: task.id,
          partLabel: task.partLabel,
          isCorrect,
          critique: isCorrect
            ? `Correct (${expected}). ${task.explanation || ''}`
            : `Your answer: "${userAns || '(unanswered)'}". Correct: "${expected}". ${task.explanation || ''}`,
          audio_prosody_note: 'Deterministic MCQ check (offline).',
          sample_band9_upgrade: expected,
        });
      }

      const mcqTotal = mcqTasks.length;
      const mcqPct = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 100) : 0;
      const detectedCefr = pctToCefr(mcqPct);
      const ielts = pctToIeltsRange(mcqPct);
      const toefl = pctToToeflRange(mcqPct);
      const toeicScore = Math.round(200 + (mcqPct / 100) * 750);

      let scoreLabel = `MCQ: ${mcqCorrect}/${mcqTotal} (${mcqPct}%) — Est. ${detectedCefr}`;
      if (test.code.startsWith('IELTS')) {
        scoreLabel = `MCQ ${mcqCorrect}/${mcqTotal} (${mcqPct}%) • ${ielts.label}`;
      } else if (test.code.startsWith('TOEFL')) {
        scoreLabel = `MCQ ${mcqCorrect}/${mcqTotal} (${mcqPct}%) • ${toefl.label}`;
      }

      const openTasks = tasks.filter((t) => t.taskType === 'speaking' || t.taskType === 'writing');
      let aiGradedOpen = false;
      let aiSummaryNote = '';

      if (requestAiOpenGrading && openTasks.length > 0) {
        if (!resolveApiKey(headerKey)) {
          return missingApiKeyResponse('AI Writing/Speaking Rubric Grader');
        }

        const ai = createGeminiClient(headerKey);
        const rubrics = loadExamRubrics();
        const openPayload = openTasks.map((t) => ({
          id: t.id,
          partLabel: t.partLabel,
          taskType: t.taskType,
          prompt: t.prompt,
          userText: responses[t.id]?.text || '',
        }));

        const aiPrompt = `You are an English writing and speaking rubric evaluator.
Grade ONLY the open-ended writing/speaking responses below using these publicly published rubric descriptors:
${JSON.stringify(rubrics)}

Test: ${test.title} (${test.scoringScale})
Open responses:
${JSON.stringify(openPayload)}

IMPORTANT: Return a RANGE estimate explicitly labeled "Estimated - not an official score".
Return strict JSON matching the schema.`;

        const aiRes = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: aiPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                range_label: { type: Type.STRING },
                summary: { type: Type.STRING },
                task_feedback: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      taskId: { type: Type.STRING },
                      critique: { type: Type.STRING },
                      upgrade: { type: Type.STRING },
                    },
                    required: ['taskId', 'critique', 'upgrade'],
                  },
                },
              },
              required: ['range_label', 'summary', 'task_feedback'],
            },
          },
        });

        const parsedAi = JSON.parse(aiRes.text || '{}') as {
          range_label?: string;
          summary?: string;
          task_feedback?: Array<{ taskId: string; critique: string; upgrade: string }>;
        };
        aiGradedOpen = true;
        aiSummaryNote = parsedAi.summary || '';
        if (parsedAi.range_label) {
          scoreLabel = `${parsedAi.range_label} (Estimated - not an official score)`;
        }
        for (const t of openTasks) {
          const fb = parsedAi.task_feedback?.find((x) => x.taskId === t.id);
          perTaskFeedback.push({
            taskId: t.id,
            partLabel: t.partLabel,
            critique: fb?.critique || 'Evaluated via AI rubric.',
            audio_prosody_note: 'AI rubric estimate (not an official score).',
            sample_band9_upgrade: fb?.upgrade || '',
          });
        }
      } else {
        for (const t of openTasks) {
          const userText = (responses[t.id]?.text || '').trim();
          const words = userText ? userText.split(/\s+/).length : 0;
          perTaskFeedback.push({
            taskId: t.id,
            partLabel: t.partLabel,
            critique: userText
              ? `Recorded ${words} words locally. Click "Grade Speaking/Writing with AI (Needs API key)" for rubric band-range feedback.`
              : 'Skipped open-ended prompt (optional).',
            audio_prosody_note: 'Offline mode — deterministic MCQ scored above.',
            sample_band9_upgrade: 'Optional AI rubric feedback requires a Gemini API key.',
          });
        }
      }

      const report: ExamScoreReport = {
        detected_cefr: detectedCefr,
        score_label: scoreLabel,
        score_range_label: test.code.startsWith('IELTS') ? ielts.label : toefl.label,
        disclaimer: 'Estimated - not an official score. MCQ sections are deterministically graded; speaking/writing estimates use optional AI rubrics.',
        numeric_score: mcqPct,
        mcq_correct: mcqCorrect,
        mcq_total: mcqTotal,
        mcq_percentage: mcqPct,
        ai_graded_open_responses: aiGradedOpen,
        estimated_ielts_band: ielts.band,
        estimated_toefl_score: toefl.score,
        estimated_toeic_score: toeicScore,
        subscores: {
          pronunciation: mcqPct,
          intonation_prosody: mcqPct,
          fluency: mcqPct,
          grammar: mcqPct,
          vocabulary: mcqPct,
        },
        overall_summary:
          aiSummaryNote ||
          `You scored ${mcqCorrect}/${mcqTotal} (${mcqPct}%) on the deterministic MCQ sections (Estimated ${detectedCefr} — not an official score).`,
        strengths:
          mcqPct >= 75
            ? ['Strong comprehension and grammar accuracy on deterministic MCQ sections.']
            : ['Completed full practice section under exam-style structure.'],
        priority_improvements:
          mcqPct < 80
            ? ['Review the explanations for missed listening, reading, and grammar items below.']
            : ['Try timed speaking/writing prompts with optional AI rubric feedback.'],
        per_task_feedback: perTaskFeedback,
      };

      db.insert(testAttempts)
        .values({
          profileId,
          testId,
          scoreLabel: report.score_label,
          detectedCefr: report.detected_cefr,
          numericScore: report.numeric_score,
          subscoresJson: JSON.stringify(report.subscores),
          detailedReportJson: JSON.stringify(report),
        })
        .run();

      applyActivityXp(profileId, 45, { gemsDelta: 25, timeZone: tz });
      bumpQuestProgress(profileId, 'exam_practice', 1, tz);

      return NextResponse.json({ report });
    }

    return NextResponse.json({ error: 'Unknown test action' }, { status: 400 });
  } catch (error) {
    if (isMissingKeyError(error)) {
      return missingApiKeyResponse('AI Exam Speaking/Writing Grader');
    }
    console.error('POST /api/tests/[id] error:', error);
    return NextResponse.json({ error: 'Exam practice request failed' }, { status: 500 });
  }
}
