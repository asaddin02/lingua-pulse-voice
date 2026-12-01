// Browser-only Offline Whisper STT powered by @huggingface/transformers (Xenova/whisper-tiny.en)
// Lazily imported ONLY when the user explicitly selects Offline Whisper and clicks record or preload.
// Zero module-level imports of @huggingface/transformers so SSR and default page loads stay lightweight.

export const WHISPER_MODEL_ID = 'Xenova/whisper-tiny.en';

export interface WhisperProgressEvent {
  status: string;
  progress?: number;
  file?: string;
  loaded?: number;
  total?: number;
  message?: string;
}

export type WhisperProgressCallback = (event: WhisperProgressEvent) => void;

export interface WhisperTranscribeResult {
  text: string;
  durationMs: number;
  device: 'webgpu' | 'wasm';
}

export interface WhisperRecordingSession {
  stream: MediaStream;
  stop: () => Promise<Blob>;
  cancel: () => void;
}

type AsrCallable = (
  audio: Float32Array,
  options?: Record<string, unknown>
) => Promise<{ text?: string } | Array<{ text?: string }>>;

let asrPipelinePromise: Promise<AsrCallable> | null = null;
let activeDevice: 'webgpu' | 'wasm' = 'wasm';
let modelLoaded = false;

export function isWhisperModelLoaded(): boolean {
  return modelLoaded;
}

export function getWhisperActiveDevice(): 'webgpu' | 'wasm' {
  return activeDevice;
}

async function detectPreferredDevice(): Promise<'webgpu' | 'wasm'> {
  if (typeof navigator === 'undefined') return 'wasm';
  try {
    const navWithGpu = navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (navWithGpu.gpu && typeof navWithGpu.gpu.requestAdapter === 'function') {
      const adapter = await navWithGpu.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back to WASM if WebGPU probe fails
  }
  return 'wasm';
}

function formatWhisperLoadError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown error');
  const lower = raw.toLowerCase();
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (
    isOffline ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network error') ||
    lower.includes('err_internet_disconnected') ||
    lower.includes('load failed')
  ) {
    return new Error(
      'Offline Whisper model (~40–75MB) is not cached in this browser yet. Connect to the internet once to download and cache it, or switch to Web Speech API in Settings.'
    );
  }

  return new Error(`Offline Whisper failed to initialize: ${raw}`);
}

async function loadAsrPipeline(onProgress?: WhisperProgressCallback): Promise<AsrCallable> {
  if (typeof window === 'undefined') {
    throw new Error('Offline Whisper STT can only run in the browser.');
  }

  if (asrPipelinePromise) {
    if (modelLoaded) {
      onProgress?.({ status: 'ready', progress: 100, message: 'Offline Whisper ready' });
    }
    return asrPipelinePromise;
  }

  asrPipelinePromise = (async () => {
    try {
      onProgress?.({
        status: 'loading',
        progress: 0,
        message: 'Loading Whisper runtime...',
      });

      const transformers = await import('@huggingface/transformers');
      const { pipeline, env } = transformers;

      // Ensure browser Cache API is used and skip local /models/ 404 probes
      env.allowLocalModels = false;
      env.useBrowserCache = true;

      const preferredDevice = await detectPreferredDevice();

      const progressCallback = (info: Record<string, unknown>) => {
        const status = typeof info.status === 'string' ? info.status : 'progress';
        const progress = typeof info.progress === 'number' ? Math.round(info.progress) : undefined;
        const file = typeof info.file === 'string' ? info.file : undefined;
        const loaded = typeof info.loaded === 'number' ? info.loaded : undefined;
        const total = typeof info.total === 'number' ? info.total : undefined;

        let message = 'Loading Whisper model...';
        if (status === 'initiate' && file) {
          message = `Preparing ${file}...`;
        } else if (status === 'download' && file) {
          message = `Downloading ${file}...`;
        } else if (status === 'progress' && progress !== undefined) {
          message = `Downloading Whisper (${progress}%)...`;
        } else if (status === 'done') {
          message = 'Caching model weights...';
        } else if (status === 'ready') {
          message = 'Offline Whisper ready';
        }

        onProgress?.({ status, progress, file, loaded, total, message });
      };

      const createPipeline = async (device: 'webgpu' | 'wasm'): Promise<AsrCallable> => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const pipe = await (pipeline as any)('automatic-speech-recognition', WHISPER_MODEL_ID, {
          dtype: 'q8',
          device,
          progress_callback: progressCallback,
        });
        activeDevice = device;
        return pipe as AsrCallable;
      };

      let asr: AsrCallable;
      if (preferredDevice === 'webgpu') {
        try {
          asr = await createPipeline('webgpu');
        } catch {
          onProgress?.({
            status: 'loading',
            message: 'WebGPU unavailable for Whisper, falling back to WASM...',
          });
          asr = await createPipeline('wasm');
        }
      } else {
        asr = await createPipeline('wasm');
      }

      modelLoaded = true;
      onProgress?.({ status: 'ready', progress: 100, message: 'Offline Whisper ready' });
      return asr;
    } catch (err) {
      asrPipelinePromise = null;
      modelLoaded = false;
      throw formatWhisperLoadError(err);
    }
  })();

  return asrPipelinePromise;
}

export async function preloadWhisperModel(onProgress?: WhisperProgressCallback): Promise<void> {
  await loadAsrPipeline(onProgress);
}

/**
 * Decodes an audio Blob (webm/mp4/ogg/wav) into a 16kHz mono Float32Array suitable for Whisper.
 */
export async function decodeAudioBlobTo16kMono(blob: Blob): Promise<Float32Array> {
  if (typeof window === 'undefined') {
    throw new Error('Audio decoding is only available in the browser.');
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('Browser AudioContext is unavailable for offline transcription.');
  }

  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const targetSampleRate = 16000;

    if (decoded.sampleRate === targetSampleRate && decoded.numberOfChannels === 1) {
      return new Float32Array(decoded.getChannelData(0));
    }

    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
    const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    return new Float32Array(rendered.getChannelData(0));
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}

/**
 * Starts microphone capture via MediaRecorder for Offline Whisper transcription.
 */
export async function startWhisperRecording(): Promise<WhisperRecordingSession> {
  if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      'Microphone access is unavailable in this browser. Type your response manually or check site permissions.'
    );
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw new Error(
        'Microphone permission was denied. Allow microphone access in your browser settings to use Offline Whisper.'
      );
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      throw new Error('No microphone was detected on this device.');
    }
    throw new Error(
      `Could not access microphone: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }

  const preferredTypes = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  let mimeType = '';
  for (const t of preferredTypes) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) {
      mimeType = t;
      break;
    }
  }

  const chunks: Blob[] = [];
  const mediaRecorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const cleanup = () => {
    stream.getTracks().forEach((track) => track.stop());
  };

  mediaRecorder.start(200);

  return {
    stream,
    cancel: () => {
      try {
        if (mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      } catch {
        // ignore
      }
      cleanup();
    },
    stop: () =>
      new Promise<Blob>((resolve, reject) => {
        if (mediaRecorder.state === 'inactive') {
          cleanup();
          resolve(new Blob(chunks, { type: mimeType || 'audio/webm' }));
          return;
        }
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || mimeType || 'audio/webm' });
          cleanup();
          resolve(blob);
        };
        mediaRecorder.onerror = () => {
          cleanup();
          reject(new Error('Recording failed while stopping microphone capture.'));
        };
        mediaRecorder.stop();
      }),
  };
}

function cleanWhisperTranscript(raw: string): string {
  return raw
    .replace(/\[BLANK_AUDIO\]/gi, '')
    .replace(/\(silence\)/gi, '')
    .replace(/\[silence\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function transcribeFloat32WithWhisper(
  audio16k: Float32Array,
  onProgress?: WhisperProgressCallback
): Promise<WhisperTranscribeResult> {
  const started = performance.now();
  const asr = await loadAsrPipeline(onProgress);

  onProgress?.({ status: 'transcribing', message: 'Transcribing locally with Whisper...' });

  const output = await asr(audio16k);
  const rawText = Array.isArray(output)
    ? output.map((o) => o?.text || '').join(' ')
    : output?.text || '';

  return {
    text: cleanWhisperTranscript(rawText),
    durationMs: Math.round(performance.now() - started),
    device: activeDevice,
  };
}

export async function transcribeAudioBlobWithWhisper(
  blob: Blob,
  onProgress?: WhisperProgressCallback
): Promise<WhisperTranscribeResult> {
  if (!blob || blob.size < 200) {
    throw new Error('Recording was too short. Hold or speak for at least a second and try again.');
  }
  const audio16k = await decodeAudioBlobTo16kMono(blob);
  return transcribeFloat32WithWhisper(audio16k, onProgress);
}
