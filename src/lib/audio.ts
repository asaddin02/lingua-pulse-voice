// Native MediaRecorder helper (audio/webm -> base64) + Web Audio API Duolingo-style SFX

export interface RecordedAudio {
  base64: string;
  mimeType: string;
  blobUrl: string;
  blob?: Blob;
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;

  async start(): Promise<MediaStream> {
    this.chunks = [];
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.stream = stream;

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

    this.mediaRecorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    this.mediaRecorder.start(200);
    return stream;
  }

  async stop(): Promise<RecordedAudio | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        this.cleanup();
        resolve(null);
        return;
      }

      const mimeType = this.mediaRecorder.mimeType || 'audio/webm';
      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(this.chunks, { type: mimeType });
        this.cleanup();
        if (blob.size < 200) {
          resolve(null);
          return;
        }
        const base64 = await blobToBase64(blob);
        const cleanMime = mimeType.split(';')[0] || 'audio/webm';
        resolve({
          base64,
          mimeType: cleanMime,
          blobUrl: URL.createObjectURL(blob),
          blob,
        });
      };

      this.mediaRecorder.stop();
    });
  }

  cleanup() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.mediaRecorder = null;
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Offline Web Audio API synthesized sound effects (Duolingo chime, error thud, fanfare)
let sharedAudioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedAudioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playSfx(type: 'correct' | 'wrong' | 'complete' | 'tap', enabled = true) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, startOffset: number, duration: number, gainVal = 0.12, wave: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(gainVal, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration);
  };

  if (type === 'correct') {
    playTone(523.25, 0, 0.14, 0.12, 'triangle'); // C5
    playTone(659.25, 0.08, 0.22, 0.14, 'triangle'); // E5
  } else if (type === 'wrong') {
    playTone(220, 0, 0.16, 0.12, 'sawtooth');
    playTone(175, 0.1, 0.24, 0.11, 'sawtooth');
  } else if (type === 'complete') {
    playTone(523.25, 0, 0.14, 0.12, 'triangle');
    playTone(659.25, 0.1, 0.14, 0.12, 'triangle');
    playTone(783.99, 0.2, 0.16, 0.14, 'triangle');
    playTone(1046.5, 0.32, 0.35, 0.15, 'triangle');
  } else if (type === 'tap') {
    playTone(440, 0, 0.05, 0.05, 'sine');
  }
}
