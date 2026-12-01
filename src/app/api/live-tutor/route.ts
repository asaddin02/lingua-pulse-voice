export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
} from '@/db';
import { liveSessions, mistakes } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import {
  createGeminiClient,
  GEMINI_MODEL,
  isMissingKeyError,
  missingApiKeyResponse,
  resolveApiKey,
} from '@/lib/gemini';
import { Type } from '@google/genai';
import { LiveFeedback } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const sessions = db
      .select()
      .from(liveSessions)
      .where(eq(liveSessions.profileId, profileId))
      .orderBy(desc(liveSessions.id))
      .limit(20)
      .all();

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error('GET /api/live-tutor error:', error);
    return NextResponse.json({ error: 'Failed to load live sessions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const userMessage = String(body.userMessage || '').trim();
    const audioBase64 = body.audioBase64 ? String(body.audioBase64) : '';
    const audioMimeType = String(body.audioMimeType || 'audio/webm');
    const mode = String(body.mode || 'Free Talk');
    const scenario = String(body.scenario || 'Free Talk');
    const accent = String(body.accent || 'US English');
    const targetShadowPhrase = body.targetShadowPhrase ? String(body.targetShadowPhrase) : '';
    const sessionId = body.sessionId ? Number(body.sessionId) : null;
    const history = (body.history || []) as Array<{ role: string; text: string }>;

    if (!userMessage && !audioBase64) {
      return NextResponse.json({ error: 'Provide voice audio or text message' }, { status: 400 });
    }

    const headerKey = req.headers.get('x-gemini-api-key');
    if (!resolveApiKey(headerKey)) {
      return missingApiKeyResponse('AI Live Tutor');
    }

    const ai = createGeminiClient(headerKey);
    const recentHistoryText = history
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Learner' : 'Tutor'}: ${h.text}`)
      .join('\n');

    const prompt = `You are a warm, human-like English Live Speaking & Prosody Tutor (${accent}).
Mode: ${mode}
Scenario: ${scenario}
${targetShadowPhrase ? `Target Shadowing Phrase: "${targetShadowPhrase}"` : ''}

Recent Conversation:
${recentHistoryText || '(Start of conversation)'}

${audioBase64 ? 'LISTEN DIRECTLY to the attached raw audio recording.' : `Learner text input: "${userMessage}"`}
Return strict JSON with scores, pronunciation_analysis, grammar_correction, native_upgrade, and ai_reply.`;

    const contents: Array<string | { inlineData: { mimeType: string; data: string } }> = [];
    if (audioBase64) {
      contents.push({ inlineData: { mimeType: audioMimeType, data: audioBase64 } });
    }
    contents.push(prompt);

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript_heard: { type: Type.STRING },
            scores: {
              type: Type.OBJECT,
              properties: {
                pronunciation: { type: Type.INTEGER },
                intonation: { type: Type.INTEGER },
                fluency: { type: Type.INTEGER },
                grammar: { type: Type.INTEGER },
                vocabulary: { type: Type.INTEGER },
              },
              required: ['pronunciation', 'intonation', 'fluency', 'grammar', 'vocabulary'],
            },
            pronunciation_analysis: {
              type: Type.OBJECT,
              properties: {
                fluency_score: { type: Type.INTEGER },
                summary: { type: Type.STRING },
                intonation_note: { type: Type.STRING },
                stress_rhythm_note: { type: Type.STRING },
                tricky_sounds: { type: Type.ARRAY, items: { type: Type.STRING } },
                word_breakdown: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      status: { type: Type.STRING, enum: ['accurate', 'needs_work', 'missed'] },
                      phoneticHint: { type: Type.STRING },
                    },
                    required: ['word', 'status'],
                  },
                },
              },
              required: [
                'fluency_score',
                'summary',
                'intonation_note',
                'stress_rhythm_note',
                'tricky_sounds',
                'word_breakdown',
              ],
            },
            grammar_correction: {
              type: Type.OBJECT,
              properties: {
                has_error: { type: Type.BOOLEAN },
                original_phrase: { type: Type.STRING },
                corrected_phrase: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['has_error', 'original_phrase', 'corrected_phrase', 'explanation'],
            },
            native_upgrade: {
              type: Type.OBJECT,
              properties: {
                natural_phrase: { type: Type.STRING },
                why_it_sounds_native: { type: Type.STRING },
              },
              required: ['natural_phrase', 'why_it_sounds_native'],
            },
            ai_reply: { type: Type.STRING },
          },
          required: [
            'transcript_heard',
            'scores',
            'pronunciation_analysis',
            'grammar_correction',
            'native_upgrade',
            'ai_reply',
          ],
        },
      },
    });

    const feedback = JSON.parse(response.text || '{}') as LiveFeedback;
    const stats = getOrRefreshProfileStats(profileId, tz);

    const blend = (prev: number, next: number) => Math.round(prev * 0.8 + next * 0.2);
    applyActivityXp(profileId, 12, {
      gemsDelta: 4,
      speakingMinsDelta: 1,
      timeZone: tz,
      extraStats: {
        pronunciationScore: blend(stats.pronunciationScore, feedback.scores.pronunciation),
        intonationScore: blend(stats.intonationScore, feedback.scores.intonation),
        fluencyScore: blend(stats.fluencyScore, feedback.scores.fluency),
        grammarScore: blend(stats.grammarScore, feedback.scores.grammar),
        vocabScore: blend(stats.vocabScore, feedback.scores.vocabulary),
        totalSpeakingTurns: stats.totalSpeakingTurns + 1,
      },
    });

    if (feedback.grammar_correction?.has_error) {
      db.insert(mistakes)
        .values({
          profileId,
          source: 'live_tutor',
          category: 'grammar',
          originalText: feedback.grammar_correction.original_phrase,
          expectedOrCorrected: feedback.grammar_correction.corrected_phrase,
          explanation: feedback.grammar_correction.explanation,
          mastered: false,
        })
        .run();
    }

    const updatedHistory = [
      ...history,
      { role: 'user', text: feedback.transcript_heard || userMessage },
      { role: 'assistant', text: feedback.ai_reply },
    ];

    let activeSessionId = sessionId;
    if (activeSessionId) {
      db.update(liveSessions)
        .set({
          messagesJson: JSON.stringify(updatedHistory),
          avgFluencyScore: feedback.scores.fluency,
        })
        .where(eq(liveSessions.id, activeSessionId))
        .run();
    } else {
      const ins = db
        .insert(liveSessions)
        .values({
          profileId,
          scenarioTitle: `${mode}: ${scenario}`,
          messagesJson: JSON.stringify(updatedHistory),
          avgFluencyScore: feedback.scores.fluency,
        })
        .run();
      activeSessionId = Number(ins.lastInsertRowid);
    }

    return NextResponse.json({
      sessionId: activeSessionId,
      feedback,
      heardNativeAudio: Boolean(audioBase64),
    });
  } catch (error) {
    if (isMissingKeyError(error)) {
      return missingApiKeyResponse('AI Live Tutor');
    }
    console.error('POST /api/live-tutor error:', error);
    return NextResponse.json(
      { error: 'AI Live Tutor request failed. Check your API key or network.' },
      { status: 500 }
    );
  }
}
