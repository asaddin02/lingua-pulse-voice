import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

export function resolveApiKey(headerKey?: string | null): string | null {
  const trimmedHeader = headerKey?.trim();
  if (trimmedHeader) return trimmedHeader;
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey && envKey !== 'your_gemini_api_key_here') return envKey;
  return null;
}

export function hasServerApiKey(): boolean {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(envKey && envKey !== 'your_gemini_api_key_here');
}

export function missingApiKeyResponse(featureName = 'This optional AI feature') {
  return NextResponse.json(
    {
      error: 'NEEDS_API_KEY',
      needsApiKey: true,
      message: `${featureName} needs a Gemini API key. Add your key in Settings or set GEMINI_API_KEY in .env.local. All 500 stages, deterministic grading, SRS review, Phoneme Lab, and exam MCQ sections work completely offline without a key.`,
    },
    { status: 503 }
  );
}

export function createGeminiClient(headerKey?: string | null): GoogleGenAI {
  const apiKey = resolveApiKey(headerKey);
  if (!apiKey) {
    throw new Error(
      'NEEDS_API_KEY: Add your Gemini API key in Settings or set GEMINI_API_KEY in .env.local.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

export function isMissingKeyError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.message.includes('NEEDS_API_KEY') || err.message.includes('MISSING_API_KEY');
}

export const GEMINI_MODEL = 'gemini-2.5-flash';
