import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized } from '@/db';
import { stages } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  createGeminiClient,
  GEMINI_MODEL,
  isMissingKeyError,
  missingApiKeyResponse,
  resolveApiKey,
} from '@/lib/gemini';
import { Type } from '@google/genai';
import { StageExercise } from '@/lib/types';

/**
 * Strictly opt-in "AI Extra Practice" endpoint.
 * Default stage play NEVER calls this route; it loads static files from content/stages/XXXX.json.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    ensureDbInitialized();
    const stageId = Number(params.id);
    if (Number.isNaN(stageId) || stageId < 1 || stageId > 500) {
      return NextResponse.json({ error: 'Invalid stage ID (1-500)' }, { status: 400 });
    }

    const stage = db.select().from(stages).where(eq(stages.id, stageId)).get();
    if (!stage) {
      return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    }

    const headerKey = req.headers.get('x-gemini-api-key');
    if (!resolveApiKey(headerKey)) {
      return missingApiKeyResponse('AI Extra Practice');
    }

    const ai = createGeminiClient(headerKey);

    const prompt = `Generate 5 optional BONUS practice exercises for:
- Stage ${stage.stageNumber} of 500: "${stage.title}" (${stage.cefrPlus})
- Grammar Focus: ${stage.grammarFocus}
- Vocabulary Theme: ${stage.vocabTheme}

Use a mix of word_bank, fill_blank, error_spotter, listen_type, and speak_phrase.
Return strict JSON with { "exercises": [...] }.`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            exercises: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: {
                    type: Type.STRING,
                    enum: ['word_bank', 'listen_type', 'speak_phrase', 'fill_blank', 'error_spotter'],
                  },
                  prompt: { type: Type.STRING },
                  targetSentence: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  wordTiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctOption: { type: Type.STRING },
                  flawedSentence: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  phoneticTip: { type: Type.STRING },
                },
                required: ['id', 'type', 'prompt', 'targetSentence', 'explanation'],
              },
            },
          },
          required: ['exercises'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}') as { exercises?: StageExercise[] };
    const exercises = (parsed.exercises || []).map((ex, idx) => ({
      ...ex,
      id: ex.id || `ai-extra-${stageId}-${idx + 1}`,
    }));

    return NextResponse.json({ exercises, extraPractice: true });
  } catch (error) {
    if (isMissingKeyError(error)) {
      return missingApiKeyResponse('AI Extra Practice');
    }
    console.error('POST /api/stage/[id]/generate error:', error);
    return NextResponse.json(
      { error: 'AI Extra Practice failed. Your static lesson still works offline.' },
      { status: 500 }
    );
  }
}
