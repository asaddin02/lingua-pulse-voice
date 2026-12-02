import {playVoice, stopVoice} from './voice.mjs';
import {coaching, differences} from './compare.mjs';

import {recordingHint} from './recording.mjs';

const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), el => [el.id, el]));
const pages = 'https://asaddin02.github.io/lingua-pulse-voice/';
const hostedByApp = location.pathname.startsWith('/practice/');
const base = hostedByApp ? pages : new URL('../', location.href).href;
const embedded = window.parent !== window && new URLSearchParams(location.search).has('embed');
document.body.classList.toggle('embedded', embedded);
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let phrases = [], index = 0, session = null, replayUrl = '', focusWord = '', serverAsr = false;
function voiceSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('lingua_pulse_settings_v2') || '{}') || {}; } catch {}
  return { ttsEngine:'studio', tutorAccent:'US English', ttsVoice:'', speechRate:0.95, ...saved,
    localSpeechUrl:saved.localSpeechUrl || 'http://127.0.0.1:8100' };
}
const settings = voiceSettings();
document.documentElement.classList.toggle('dark', settings.theme === 'dark');
ui.tempo.textContent = 'Tempo ' + settings.speechRate.toLocaleString('id-ID') + '×';
const item = () => phrases[index];
const say = message => { ui.status.textContent = message; };

function buttons() {
  const busy = Boolean(session);
  for (const el of [ui.normal, ui.slow, ui.phrase, ui.word]) el.disabled = busy;
  ui.next.disabled = busy || index === phrases.length-1;
  ui.prev.disabled = busy || !index;
  ui.record.disabled = !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder ||
    (busy && session.recorder?.state !== 'recording');
  ui.record.textContent = session?.recorder?.state === 'recording' ? 'Selesai merekam' : 'Rekam suara saya';
  // Presentation only: lets the stylesheet show the real capture state.
  document.body.dataset.state = !session ? 'ready' : session.recorder?.state === 'recording' ? 'recording' : session.recorder ? 'processing' : 'waiting';
}
function stopPlayback() {
  stopVoice();
  ui.mine.pause();
  window.speechSynthesis?.cancel();
}
function clearReplay() {
  ui.mine.removeAttribute('src');
  ui.mine.load();
  if (replayUrl) URL.revokeObjectURL(replayUrl);
  replayUrl = '';
  ui.replay.hidden = true;
  ui.acoustic.textContent = '';
}
function choose(position) {
  stopPlayback();
  clearReplay();
  index = position;
  const phrase = item();
  ui.level.textContent = phrase.level+' · Tahap '+phrase.stage;
  ui.target.textContent = phrase.text;
  ui.meaning.textContent = phrase.meaning;
  ui.translation.open = false;
  ui.count.textContent = (index+1)+' / '+phrases.length;
  ui.phrase.selectedIndex = index;

  history.replaceState(null, '', '#'+phrase.id);
  ui.result.hidden = true;
  say('');
  buttons();
  if (ui.record.disabled) say('Perekaman memerlukan browser dengan akses mikrofon melalui HTTPS.');
}
async function play(rate) {
  stopPlayback();
  const clip = new URL('audio/'+encodeURIComponent(item().id)+'.mp3', base).href;
  try { await playVoice(item().text, {...settings, speechRate:rate}, clip); }
  catch (error) { if (error.name !== 'AbortError') say('Contoh belum dapat diputar. Periksa pengaturan suara.'); }
}
function feedback(text) {
  if (!text.trim()) { say('Ucapan belum terdeteksi. Dekatkan mikrofon, lalu coba lagi.'); return; }
  const [edit] = differences(item().text, text);
  ui.heard.textContent = text;
  ui.tip.textContent = coaching(edit);
  focusWord = edit?.target || '';
  ui.word.hidden = !focusWord || !window.speechSynthesis;
  ui.word.textContent = 'Dengarkan “'+focusWord+'”';
  ui.result.hidden = false;
  if (embedded) parent.postMessage({type:'linguapulse-transcript', id:item().id, text}, location.origin);
}
function stopCapture(s) {
  if (s.recorder?.state === 'recording') s.recorder.stop();
  try { s.recognition?.stop(); } catch {}
}
async function record() {
  if (session) { stopCapture(session); return; }
  stopPlayback();
  clearReplay();
  ui.result.hidden = true;
  const s = {chunks:[], text:'', error:'', invalid:false};
  session = s;
  buttons();
  say('Menunggu izin mikrofon…');
  try {
    s.stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (s.invalid) { s.stream.getTracks().forEach(t => t.stop()); return; }
    s.recorder = new MediaRecorder(s.stream);
    s.recorder.ondataavailable = e => { if (e.data.size) s.chunks.push(e.data); };
    s.recorder.onstop = async () => {
      s.stream.getTracks().forEach(t => t.stop());
      clearTimeout(s.timer);
      if (s.invalid) return;
      buttons();
      const blob = new Blob(s.chunks, {type:s.recorder.mimeType});
      replayUrl = URL.createObjectURL(blob);
      ui.mine.src = replayUrl;
      ui.replay.hidden = false;
      const currentUrl = replayUrl;
      if (window.AudioContext) {
        const context = new AudioContext();
        blob.arrayBuffer().then(buffer => context.decodeAudioData(buffer)).then(audio => {
          if (currentUrl === replayUrl) ui.acoustic.textContent = recordingHint(audio.getChannelData(0), audio.sampleRate);
        }).catch(() => {}).finally(() => context.close().catch(() => {}));
      }
      say('Memeriksa ucapan…');
      try {
        if (serverAsr) {
          const form = new FormData();
          form.append('file', blob, 'practice.audio');
          const res = await fetch('/api/practice-transcript', {method:'POST', body:form, signal:AbortSignal.timeout(120000)});
          if (!res.ok) throw new Error('Transkripsi server belum tersedia. Putar rekamanmu atau coba lagi.');
          s.text = (await res.json()).text;
        } else if (s.done) {
          await Promise.race([s.done, new Promise(resolve => setTimeout(resolve, 3500))]);
        }
        if (s.invalid) return;
        say('');
        if (s.text) feedback(s.text);
        else say(s.error || (Recognition || serverAsr ? 'Ucapan belum terdeteksi. Coba rekam lagi.' :
          'Rekaman siap diputar. Gunakan Chrome dengan layanan pengenal suara aktif atau buka versi Codespaces untuk koreksi.'));
      } catch (e) { if (!s.invalid) say(e.message); }
      finally {
        try { s.recognition?.abort(); } catch {}
        if (session === s) { session = null; buttons(); }
      }
    };
    if (!serverAsr && Recognition) {
      s.recognition = new Recognition();
      s.recognition.lang = settings.tutorAccent === 'UK English' ? 'en-GB' : 'en-US';
      s.recognition.continuous = true;
      s.done = new Promise(resolve => { s.recognition.onend = resolve; });
      s.recognition.onresult = e => { s.text = Array.from(e.results, r => r[0].transcript).join(' '); };
      s.recognition.onerror = () => { s.error = 'Pengenal suara browser belum memberikan transkrip. Dengarkan rekaman atau coba versi Codespaces.'; };
      try { s.recognition.start(); } catch { s.done = null; }
    }
    s.recorder.start();
    s.timer = setTimeout(() => stopCapture(s), 45000);
    say('Sedang merekam. Tekan Selesai setelah mengucapkan kalimat.');
    buttons();
  } catch {
    s.stream?.getTracks().forEach(t => t.stop());
    try { s.recognition?.abort(); } catch {}
    session = null;
    buttons();
    say('Mikrofon belum bisa digunakan. Periksa izin mikrofon dan perangkat input di browser.');
  }
}
window.addEventListener('pagehide', () => {
  if (session) {
    session.invalid = true;
    clearTimeout(session.timer);
    stopCapture(session);
    session.stream?.getTracks().forEach(t => t.stop());
    session = null;
  }
  stopPlayback();
  clearReplay();
  if (phrases.length) buttons();
});
ui.normal.onclick = () => play(settings.speechRate);
ui.slow.onclick = () => play(settings.speechRate * 0.78);
ui.mine.onplay = stopVoice;
ui.word.onclick = () => {
  stopPlayback();
  playVoice(focusWord, {...settings, speechRate:0.78}, null)
    .catch(error => { if (error.name !== 'AbortError') say('Suara perangkat belum tersedia.'); });
};
ui.record.onclick = record;
ui.prev.onclick = () => choose(index-1);
ui.next.onclick = () => choose(index+1);
ui.phrase.onchange = () => choose(ui.phrase.selectedIndex);
try {
  if (hostedByApp) {
    const config = await fetch('/api/practice-transcript');
    serverAsr = config.ok && (await config.json()).enabled;
  }
  ui.privacy.textContent = serverAsr ? 'Rekaman dikirim ke mesin Whisper di Codespace pribadi Anda untuk transkripsi.' :
    'Pengenal suara browser dapat mengirim audio ke penyedia browser. Rekaman untuk diputar ulang hanya disimpan selama latihan ini.';
  const res = await fetch(new URL('phrases.json', base));
  if (!res.ok) throw new Error();
  phrases = await res.json();
  ui.phrase.replaceChildren(...phrases.map(p => new Option(p.level+' · '+p.stage+' · '+p.text)));
  const position = phrases.findIndex(p => p.id === location.hash.slice(1));
  if (embedded && position < 0) throw new Error();
  choose(Math.max(0, position));
} catch { ui.target.textContent = 'Latihan belum tersedia'; say('Periksa koneksi lalu muat ulang halaman.'); }
