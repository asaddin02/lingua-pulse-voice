import { loadSettings } from './settings';
import type { AppSettings } from './types';
import { playVoice } from '../../public/practice/voice.mjs';

const base = process.env.NEXT_PUBLIC_APP_BASE_PATH || '';
let manifest: Promise<Record<string, string>> | undefined;
function loadClips() {
  if (!manifest) {
    manifest = fetch(base + '/audio/manifest.json')
      .then(async (response) => {
        if (!response.ok) throw new Error('Audio manifest unavailable');
        return (await response.json()).entries || {};
      })
      .catch(() => {
        manifest = undefined;
        return {};
      });
  }
  return manifest!;
}

export async function playPhraseAudio(
  text: string,
  options: {
    rate?: number;
    voiceName?: string;
    accent?: AppSettings['tutorAccent'];
    draft?: AppSettings;
    onEnd?: () => void;
    onError?: (message: string) => void;
  } = {},
) {
  const saved = options.draft || loadSettings();
  const settings = {
    ...saved,
    speechRate: options.rate ?? saved.speechRate,
    tutorAccent: options.accent ?? saved.tutorAccent,
    ttsVoice: options.voiceName ?? saved.ttsVoice,
    localSpeechUrl:
      saved.localSpeechUrl ||
      process.env.NEXT_PUBLIC_LOCAL_SPEECH_ENGINE_URL ||
      'http://127.0.0.1:8100',
  };
  try {
    const key = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const clips = settings.ttsEngine === 'browser' ? {} : await loadClips();
    return await playVoice(
      text,
      settings,
      clips[key] ? base + clips[key] : undefined,
    );
  } catch (error) {
    if (!(error instanceof Error && error.name === 'AbortError')) {
      options.onError?.(
        error instanceof Error ? error.message : 'Audio belum tersedia.',
      );
    }
    return null;
  } finally {
    options.onEnd?.();
  }
}
