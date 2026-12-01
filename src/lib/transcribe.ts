import type { AppSettings } from './types';
import {
  transcribeAudioBlobWithWhisper,
  type WhisperProgressCallback,
} from './whisper-browser';

export async function transcribeRecording(
  blob: Blob,
  settings: AppSettings,
  onProgress: WhisperProgressCallback,
) {
  if (settings.sttEngine !== 'local_server')
    return transcribeAudioBlobWithWhisper(blob, onProgress);
  const url =
    settings.localSpeechUrl ||
    process.env.NEXT_PUBLIC_LOCAL_SPEECH_ENGINE_URL ||
    'http://127.0.0.1:8100';
  const form = new FormData();
  form.set('file', blob, 'recording.webm');
  form.set('language', 'en');
  const response = await fetch(url.replace(/\/+$/, '') + '/transcribe', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok)
    throw new Error('Transkripsi gagal. Periksa server suara di Pengaturan.');
  return (await response.json()) as { text: string };
}
