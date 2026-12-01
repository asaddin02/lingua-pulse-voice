import { speakText } from './speech';

interface AudioManifest {
  version: number;
  entries: Record<string, string>; // normalized text or key -> /audio/...
}

let cachedManifest: AudioManifest | null = null;
let manifestLoading: Promise<AudioManifest | null> | null = null;

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadManifest(): Promise<AudioManifest | null> {
  if (typeof window === 'undefined') return null;
  if (cachedManifest) return cachedManifest;
  if (!manifestLoading) {
    manifestLoading = fetch((process.env.NEXT_PUBLIC_APP_BASE_PATH || '')+'/audio/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        cachedManifest = data && typeof data === 'object' ? (data as AudioManifest) : null;
        return cachedManifest;
      })
      .catch(() => null);
  }
  return manifestLoading;
}

/**
 * Playback priority:
 * 1. Optional Local Neural Speech Engine (POST ${localSpeechUrl}/tts -> WAV blob)
 * 2. Pre-rendered static audio from /audio/manifest.json
 * 3. Browser speechSynthesis fallback (100% offline zero-setup default)
 */
export async function playPhraseAudio(
  text: string,
  options?: {
    rate?: number;
    voiceName?: string;
    accent?: 'US English' | 'UK English';
    localSpeechUrl?: string;
    onEnd?: () => void;
  }
): Promise<'local_neural' | 'prerendered' | 'tts'> {
  if (typeof window === 'undefined') {
    options?.onEnd?.();
    return 'tts';
  }

  const configuredUrl = (
    options?.localSpeechUrl ||
    process.env.NEXT_PUBLIC_LOCAL_SPEECH_ENGINE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (configuredUrl) {
    let blobUrl: string | null = null;
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${configuredUrl}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          accent: options?.accent ?? 'US English',
          voice: options?.voiceName || undefined,
          speed: options?.rate ?? 1.0,
        }),
        signal: controller.signal,
      }).finally(() => window.clearTimeout(timeoutId));

      if (res.ok) {
        const wavBlob = await res.blob();
        if (wavBlob.size > 0) {
          blobUrl = URL.createObjectURL(wavBlob);
          const audio = new Audio(blobUrl);
          audio.playbackRate = 1.0; // Speed already applied by neural TTS
          await new Promise<void>((resolve, reject) => {
            audio.onended = () => {
              if (blobUrl) URL.revokeObjectURL(blobUrl);
              options?.onEnd?.();
              resolve();
            };
            audio.onerror = () => {
              if (blobUrl) URL.revokeObjectURL(blobUrl);
              reject(new Error('Local neural WAV playback failed'));
            };
            audio.play().catch((err) => {
              if (blobUrl) URL.revokeObjectURL(blobUrl);
              reject(err);
            });
          });
          return 'local_neural';
        }
      }
    } catch {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      // Seamlessly fall back to /audio/... and browser speechSynthesis
    }
  }

  try {
    const manifest = await loadManifest();
    const key = normalizeKey(text);
    const audioUrl = manifest?.entries?.[key];
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.playbackRate = options?.rate ?? 1.0;
      await new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          options?.onEnd?.();
          resolve();
        };
        audio.onerror = () => reject(new Error('Audio load failed'));
        audio.play().catch(reject);
      });
      return 'prerendered';
    }
  } catch {
    // Fall back to speechSynthesis
  }

  speakText(text, options);
  return 'tts';
}
