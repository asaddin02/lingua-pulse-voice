import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({ enabled: Boolean(process.env.PRACTICE_WHISPER_URL) });
}

export async function POST(req: Request) {
  const service = process.env.PRACTICE_WHISPER_URL;
  if (!service) return new Response(null, { status: 503 });
  if (Number(req.headers.get('content-length')) > 8_000_000) return new Response(null, { status: 413 });
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string' || !file.size || file.size > 8_000_000) {
    return new Response(null, { status: 400 });
  }
  const audio = new FormData();
  audio.set('file', file, 'practice.audio');
  try {
    const result = await fetch(service + '/transcribe', {
      method: 'POST', body: audio, signal: AbortSignal.timeout(110000),
    });
    if (result.ok) return NextResponse.json({ text: (await result.json()).text });
    console.warn('Transcription service returned HTTP', result.status);
  } catch (err) {
    console.warn('Transcription service request failed', err instanceof Error ? err.name : 'UnknownError');
  }
  return new Response(null, { status: 503 });
}
