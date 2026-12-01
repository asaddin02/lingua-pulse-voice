import { NextRequest, NextResponse } from 'next/server';
import {
  applyActivityXp,
  db,
  ensureDbInitialized,
  getActiveProfileId,
  getOrRefreshProfileStats,
  getRequestTimezone,
} from '@/db';
import { mistakes } from '@/db/schema';
import {
  createGeminiClient,
  GEMINI_MODEL,
  isMissingKeyError,
  missingApiKeyResponse,
  resolveApiKey,
} from '@/lib/gemini';
import { Type } from '@google/genai';
import { AudioSpeechAnalysis } from '@/lib/types';

interface LocalPhonemeItem {
  symbol: string;
  score: number;
  status: 'good' | 'warn' | 'miss';
}

interface LocalWordScore {
  word: string;
  ipa: string;
  score: number;
  phonemes: LocalPhonemeItem[];
}

interface LocalPronunciationResponse {
  overallScore: number;
  transcript?: string;
  backend?: string;
  words: LocalWordScore[];
  prosodyTip: string;
}

function mapLocalScoreToAnalysis(
  local: LocalPronunciationResponse,
  fallbackTranscript: string
): AudioSpeechAnalysis {
  const overall = Math.max(0, Math.min(100, Math.round(local.overallScore ?? 0)));
  const trickySounds = Array.from(
    new Set(
      (local.words || [])
        .flatMap((w) => w.phonemes || [])
        .filter((p) => p.status !== 'good')
        .map((p) => `/${p.symbol}/`)
    )
  ).slice(0, 6);

  const wordBreakdown = (local.words || []).map((w) => {
    const status: 'accurate' | 'needs_work' | 'missed' =
      w.score >= 80 ? 'accurate' : w.score >= 55 ? 'needs_work' : 'missed';
    const weakPhonemes = (w.phonemes || [])
      .filter((p) => p.status !== 'good')
      .map((p) => `/${p.symbol}/ (${p.score}%)`)
      .join(', ');
    return {
      word: w.word,
      status,
      phoneticHint: weakPhonemes ? `${w.ipa} — check ${weakPhonemes}` : w.ipa,
      ipa: w.ipa,
      score: w.score,
      phonemes: w.phonemes,
    };
  });

  const missedCount = wordBreakdown.filter((w) => w.status === 'missed').length;
  const fluencyScore = Math.max(
    40,
    Math.min(100, overall - missedCount * 5 + (missedCount === 0 ? 3 : 0))
  );

  return {
    overall_score: overall,
    pronunciation_score: overall,
    intonation_score: Math.max(45, Math.min(100, overall - 2)),
    stress_rhythm_score: Math.max(45, Math.min(100, overall - 1)),
    fluency_score: fluencyScore,
    transcript_heard: local.transcript || fallbackTranscript || '(local acoustic audio)',
    intonation_feedback: local.prosodyTip,
    stress_rhythm_feedback: local.prosodyTip,
    pronunciation_feedback:
      trickySounds.length > 0
        ? `Acoustic phoneme GOP score: ${overall}/100. Focus on ${trickySounds.join(', ')}.`
        : `Acoustic phoneme GOP score: ${overall}/100. Clear articulation across target phonemes.`,
    fluency_feedback:
      missedCount === 0
        ? 'Smooth delivery across all target words.'
        : `${missedCount} word(s) had low acoustic confidence—try speaking slightly slower and clearer.`,
    tricky_sounds: trickySounds,
    word_breakdown: wordBreakdown,
  };
}

function extensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('wav')) return '.wav';
  if (lower.includes('ogg')) return '.ogg';
  if (lower.includes('mp4') || lower.includes('m4a')) return '.m4a';
  if (lower.includes('mpeg') || lower.includes('mp3')) return '.mp3';
  return '.webm';
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const profileId = getActiveProfileId(req);
    const tz = getRequestTimezone(req);
    const body = await req.json();
    const targetSentence = String(body.targetSentence || '').trim();
    const transcript = String(body.transcript || '').trim();
    const audioBase64 = body.audioBase64 ? String(body.audioBase64) : '';
    const audioMimeType = String(body.audioMimeType || 'audio/webm');
    const accent = String(body.accent || 'US English');
    const source = (body.source as 'stage' | 'live_tutor' | 'phoneme_lab') || 'stage';

    if (!audioBase64 && !transcript) {
      return NextResponse.json(
        { error: 'Provide either recorded audio or transcript' },
        { status: 400 }
      );
    }

    // Optional Local Neural Speech Engine proxy (acoustic phoneme-level GOP scoring)
    const localSpeechUrl = (
      req.headers.get('x-local-speech-url') ||
      process.env.LOCAL_SPEECH_ENGINE_URL ||
      ''
    )
      .trim()
      .replace(/\/+$/, '');

    if (localSpeechUrl && audioBase64) {
      try {
        const audioBuffer = Uint8Array.from(atob(audioBase64), char => char.charCodeAt(0));
        const formData = new FormData();
        const blob = new Blob([audioBuffer], { type: audioMimeType });
        formData.append('file', blob, `recording${extensionFromMime(audioMimeType)}`);
        formData.append('targetSentence', targetSentence || transcript);
        formData.append('accent', accent);

        const localRes = await fetch(`${localSpeechUrl}/pronunciation-score`, {
          method: 'POST',
          body: formData,
        });

        if (localRes.ok) {
          const localData = (await localRes.json()) as LocalPronunciationResponse;
          const analysis = mapLocalScoreToAnalysis(localData, transcript);
          const stats = getOrRefreshProfileStats(profileId, tz);

          const blend = (prev: number, next: number) => Math.round(prev * 0.75 + next * 0.25);
          applyActivityXp(profileId, 8, {
            speakingMinsDelta: 1,
            timeZone: tz,
            extraStats: {
              pronunciationScore: blend(stats.pronunciationScore, analysis.pronunciation_score),
              intonationScore: blend(stats.intonationScore, analysis.intonation_score),
              fluencyScore: blend(stats.fluencyScore, analysis.fluency_score),
              totalSpeakingTurns: stats.totalSpeakingTurns + 1,
            },
          });

          if (analysis.overall_score < 75 && targetSentence) {
            db.insert(mistakes)
              .values({
                profileId,
                source,
                category: 'pronunciation',
                originalText: analysis.transcript_heard || transcript || '(voice recording)',
                expectedOrCorrected: targetSentence,
                pronunciationIssue: analysis.tricky_sounds.join(', ') || analysis.intonation_feedback,
                explanation: `${analysis.pronunciation_feedback} ${analysis.intonation_feedback}`,
                mastered: false,
              })
              .run();
          }

          return NextResponse.json({
            analysis,
            phonemeBreakdown: localData,
            engine: 'local_neural',
          });
        }
      } catch (localErr) {
        console.warn('Local Speech Engine proxy failed, falling back to Gemini:', localErr);
      }
    }

    const headerKey = req.headers.get('x-gemini-api-key');
    if (!resolveApiKey(headerKey)) {
      return missingApiKeyResponse('AI Audio Pronunciation Coach');
    }

    const ai = createGeminiClient(headerKey);

    const instruction = `You are an English pronunciation & prosody coach (${accent}).
${audioBase64 ? 'LISTEN DIRECTLY to the attached raw voice recording of the learner.' : 'Evaluate the learner transcript.'}
Target sentence: "${targetSentence}"
${transcript ? `Browser speech-to-text preview: "${transcript}"` : ''}

Evaluate intonation, word stress, phoneme clarity (with IPA hints), and fluency. Return strict JSON.`;

    const contents: Array<string | { inlineData: { mimeType: string; data: string } }> = [];
    if (audioBase64) {
      contents.push({
        inlineData: {
          mimeType: audioMimeType,
          data: audioBase64,
        },
      });
    }
    contents.push(instruction);

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overall_score: { type: Type.INTEGER },
            pronunciation_score: { type: Type.INTEGER },
            intonation_score: { type: Type.INTEGER },
            stress_rhythm_score: { type: Type.INTEGER },
            fluency_score: { type: Type.INTEGER },
            transcript_heard: { type: Type.STRING },
            intonation_feedback: { type: Type.STRING },
            stress_rhythm_feedback: { type: Type.STRING },
            pronunciation_feedback: { type: Type.STRING },
            fluency_feedback: { type: Type.STRING },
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
            'overall_score',
            'pronunciation_score',
            'intonation_score',
            'stress_rhythm_score',
            'fluency_score',
            'transcript_heard',
            'intonation_feedback',
            'stress_rhythm_feedback',
            'pronunciation_feedback',
            'fluency_feedback',
            'tricky_sounds',
            'word_breakdown',
          ],
        },
      },
    });

    const analysis = JSON.parse(response.text || '{}') as AudioSpeechAnalysis;
    const stats = getOrRefreshProfileStats(profileId, tz);

    const blend = (prev: number, next: number) => Math.round(prev * 0.75 + next * 0.25);
    applyActivityXp(profileId, 8, {
      speakingMinsDelta: 1,
      timeZone: tz,
      extraStats: {
        pronunciationScore: blend(stats.pronunciationScore, analysis.pronunciation_score),
        intonationScore: blend(stats.intonationScore, analysis.intonation_score),
        fluencyScore: blend(stats.fluencyScore, analysis.fluency_score),
        totalSpeakingTurns: stats.totalSpeakingTurns + 1,
      },
    });

    if (analysis.overall_score < 75 && targetSentence) {
      db.insert(mistakes)
        .values({
          profileId,
          source,
          category: analysis.intonation_score < analysis.pronunciation_score ? 'intonation' : 'pronunciation',
          originalText: analysis.transcript_heard || transcript || '(voice recording)',
          expectedOrCorrected: targetSentence,
          pronunciationIssue: analysis.tricky_sounds.join(', ') || analysis.intonation_feedback,
          explanation: `${analysis.pronunciation_feedback} ${analysis.intonation_feedback}`,
          mastered: false,
        })
        .run();
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    if (isMissingKeyError(error)) {
      return missingApiKeyResponse('AI Audio Pronunciation Coach');
    }
    console.error('POST /api/analyze-speech error:', error);
    return NextResponse.json(
      { error: 'AI speech analysis failed. Local Match Check remains available offline.' },
      { status: 500 }
    );
  }
}
