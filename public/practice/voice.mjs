// Shared by the lesson player and the standalone speaking studio.
let playback = null;
export function stopVoice() {
  playback?.abort();
  playback = null;
}

function playClip(url, speed, signal) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audio.preservesPitch = true;
    const stop = () => {
      audio.pause();
      reject(new DOMException('Playback cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', stop, { once: true });
    const finish = (callback) => {
      signal.removeEventListener('abort', stop);
      callback();
    };
    audio.onended = () => finish(resolve);
    audio.onerror = () =>
      finish(() => reject(new Error('Audio tidak dapat diputar.')));
    audio.play().catch((error) => finish(() => reject(error)));
  });
}

export function pickVoice(voices, accent, name) {
  const english = voices.filter((v) => /^en(?:[-_]|$)/i.test(v.lang));
  const locale = accent === 'UK English' ? 'en-gb' : 'en-us';
  const score = (voice) =>
    (voice.lang.toLowerCase().replace('_', '-') === locale ? 10 : 0) +
    (/natural|neural|premium|enhanced/i.test(voice.name) ? 4 : 0) +
    Number(voice.default);
  return (
    english.find((v) => v.name === name) ||
    english.sort((a, b) => score(b) - score(a))[0]
  );
}

function speak(text, settings, signal) {
  return new Promise((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject(new Error('Perangkat ini tidak menyediakan suara browser.'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(
      speechSynthesis.getVoices(),
      settings.tutorAccent,
      settings.ttsVoice,
    );
    if (voice) utterance.voice = voice;
    utterance.lang =
      voice?.lang ||
      (settings.tutorAccent === 'UK English' ? 'en-GB' : 'en-US');
    utterance.rate = settings.speechRate;
    const stop = () => {
      speechSynthesis.cancel();
      reject(new DOMException('Playback cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', stop, { once: true });
    utterance.onend = () => {
      signal.removeEventListener('abort', stop);
      resolve();
    };
    utterance.onerror = () => {
      signal.removeEventListener('abort', stop);
      reject(new Error('Suara browser tidak tersedia.'));
    };
    speechSynthesis.speak(utterance);
  });
}

export async function playVoice(text, settings, clipUrl) {
  stopVoice();
  const controller = new AbortController();
  playback = controller;
  const { signal } = controller;
  try {
    if (settings.ttsEngine === 'local_server' && settings.localSpeechUrl) {
      let url;
      try {
        const response = await fetch(
          settings.localSpeechUrl.replace(/\/+$/, '') + '/tts',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              accent: settings.tutorAccent,
              speed: settings.speechRate,
            }),
            signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
          },
        );
        if (!response.ok) throw new Error('Server suara belum siap.');
        url = URL.createObjectURL(await response.blob());
        signal.throwIfAborted();
        await playClip(url, 1, signal);
        return 'local_neural';
      } catch {
        signal.throwIfAborted();
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    }
    if (
      clipUrl &&
      settings.ttsEngine !== 'browser' &&
      settings.tutorAccent !== 'UK English'
    ) {
      try {
        await playClip(clipUrl, settings.speechRate, signal);
        return 'prerendered';
      } catch {
        signal.throwIfAborted();
      }
    }
    await speak(text, settings, signal);
    return 'tts';
  } finally {
    if (playback === controller) playback = null;
  }
}
