'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  BookOpen,
  KeyRound,
  X,
  Play,
  Check,
  Volume2,
} from 'lucide-react';
import type { AppSettings } from '@/lib/types';
import { playPhraseAudio } from '@/lib/audio-player';
import { stopVoice } from '../../public/practice/voice.mjs';
import { buildApiHeaders, DEFAULT_SETTINGS } from '@/lib/settings';
import {
  isWhisperModelLoaded,
  preloadWhisperModel,
} from '@/lib/whisper-browser';

type Props = {
  isOpen: boolean;
  settings: AppSettings;
  hasServerKey: boolean;
  onSave: (value: AppSettings) => void;
  onClose: () => void;
};
const sections = [
  { id: 'voice', label: 'Suara', icon: Headphones },
  { id: 'study', label: 'Belajar', icon: BookOpen },
  { id: 'ai', label: 'Tutor AI', icon: KeyRound },
] as const;

export default function SettingsModal({
  isOpen,
  settings,
  hasServerKey,
  onSave,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(settings);
  const [section, setSection] = useState<'voice' | 'study' | 'ai'>('voice');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [download, setDownload] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [saveError, setSaveError] = useState('');
  const patch = (values: Partial<AppSettings>) =>
    setDraft((previous) => ({ ...previous, ...values }));
  useEffect(() => {
    if (!isOpen) return;
    setDraft(settings);
    setSection('voice');
    setPreview('');
    setSaveError('');
    setShowKey(false);
    const element = dialog.current;
    element?.showModal();
    const synth = window.speechSynthesis;
    const loadVoices = () =>
      setVoices(synth?.getVoices().filter((v) => /^en/i.test(v.lang)) || []);
    loadVoices();
    synth?.addEventListener('voiceschanged', loadVoices);
    return () => {
      element?.close();
      synth?.removeEventListener('voiceschanged', loadVoices);
      stopVoice();
    };
  }, [isOpen, settings]);
  if (!isOpen) return null;
  const local =
    draft.sttEngine === 'local_server' || draft.ttsEngine === 'local_server';
  const serverUrl =
    draft.localSpeechUrl.trim() ||
    process.env.NEXT_PUBLIC_LOCAL_SPEECH_ENGINE_URL ||
    'http://127.0.0.1:8100';
  const naturalDefaults = {
    ttsEngine: DEFAULT_SETTINGS.ttsEngine,
    tutorAccent: DEFAULT_SETTINGS.tutorAccent,
    speechRate: DEFAULT_SETTINGS.speechRate,
    ttsVoice: '',
  };
  const usesNaturalDefaults =
    draft.ttsEngine === naturalDefaults.ttsEngine &&
    draft.tutorAccent === naturalDefaults.tutorAccent &&
    draft.speechRate === naturalDefaults.speechRate;
  async function save() {
    if (local) {
      try {
        if (!['http:', 'https:'].includes(new URL(serverUrl).protocol))
          throw new Error();
      } catch {
        setSection('voice');
        setSaveError(
          'Gunakan alamat server yang dimulai dengan http:// atau https://.',
        );
        return;
      }
    }
    if (draft.dailyXpGoal !== settings.dailyXpGoal) {
      try {
        const res = await fetch('/api/stats', {
          method: 'PATCH',
          headers: buildApiHeaders(),
          body: JSON.stringify({ dailyXpGoal: draft.dailyXpGoal }),
        });
        if (!res.ok) throw new Error();
      } catch {
        setSaveError('Target harian belum tersimpan. Coba lagi.');
        return;
      }
    }
    onSave({
      ...draft,
      localSpeechUrl: local ? serverUrl : draft.localSpeechUrl.trim(),
    });
    onClose();
  }
  async function sample() {
    setBusy(true);
    setPreview('Memutar contoh…');
    const source = await playPhraseAudio('Hello, I am ready to start today.', {
      draft,
      onError: setPreview,
    });
    if (source)
      setPreview(
        {
          local_neural: 'Diputar melalui server lokal.',
          prerendered: 'Diputar dari rekaman studio (AS).',
          tts: 'Diputar dengan suara perangkat.',
        }[source],
      );
    setBusy(false);
  }
  async function preload() {
    setDownloading(true);
    setDownload('Menyiapkan unduhan…');
    try {
      await preloadWhisperModel((ev) => {
        if (ev.message) setDownload(ev.message);
      });
      setDownload('Whisper siap digunakan.');
    } catch {
      setDownload('Unduhan belum berhasil. Periksa koneksi lalu coba kembali.');
    } finally {
      setDownloading(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="settings-dialog"
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="settings-head">
        <div>
          <h2 id="settings-title">Pengaturan</h2>
        </div>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Tutup pengaturan"
        >
          <X size={20} />
        </button>
      </div>
      <div
        className="settings-tabs"
        role="group"
        aria-label="Kategori pengaturan"
      >
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-pressed={section === id}
            onClick={() => setSection(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div className="settings-scroll">
        {section === 'voice' && (
          <>
            <div>
              <h3 className="settings-subtitle">Suara yang kamu dengar</h3>
              <p className="setting-help">
                Untuk mulai, pilih rekaman studio beraksen Amerika dengan tempo
                0,95×. Kamu bisa langsung mendengarkannya tanpa mengunduh model.
              </p>
            </div>
            <label className="setting-field">
              Suara contoh
              <select
                aria-label="Suara contoh"
                value={draft.ttsEngine}
                onChange={(e) =>
                  patch({
                    ttsEngine: e.target.value as AppSettings['ttsEngine'],
                  })
                }
              >
                <option value="studio">Rekaman studio · disarankan</option>
                <option value="browser">
                  Suara perangkat · pilih nama suara
                </option>
                <option value="local_server">
                  Server lokal · Kokoro / Piper
                </option>
              </select>
            </label>
            <p className="setting-help">
              {draft.ttsEngine === 'studio'
                ? 'Memakai rekaman Piper untuk kalimat yang tersedia dalam aksen AS. Kalimat lain dan aksen Inggris menggunakan suara perangkat.'
                : draft.ttsEngine === 'browser'
                  ? 'Pilih nama suara di bawah, lalu dengarkan contohnya. Nama seperti Natural, Neural, atau Premium bergantung pada perangkat.'
                  : 'Memakai mesin suara di komputermu. Jika server belum siap, aplikasi mencoba rekaman atau suara perangkat.'}
            </p>
            {draft.ttsEngine === 'browser' && (
              <label className="setting-field">
                Nama suara
                <select
                  aria-label="Nama suara"
                  value={draft.ttsVoice}
                  onChange={(e) => patch({ ttsVoice: e.target.value })}
                >
                  <option value="">Otomatis sesuai aksen</option>
                  {draft.ttsVoice &&
                    !voices.some((v) => v.name === draft.ttsVoice) && (
                      <option value={draft.ttsVoice}>
                        {draft.ttsVoice} · tidak tersedia di sini
                      </option>
                    )}
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                {voices.length === 0 && (
                  <small>
                    Browser belum menampilkan suara Inggris. Rekaman studio
                    tetap bisa diputar.
                  </small>
                )}
              </label>
            )}
            <div className="setting-pair">
              <label className="setting-field">
                Aksen
                <select
                  aria-label="Aksen"
                  value={draft.tutorAccent}
                  onChange={(e) =>
                    patch({
                      tutorAccent: e.target.value as AppSettings['tutorAccent'],
                      ttsVoice: '',
                    })
                  }
                >
                  <option value="US English">Amerika Serikat</option>
                  <option value="UK English">Inggris Raya</option>
                </select>
              </label>
              <label className="setting-field">
                Tempo
                <select
                  aria-label="Tempo"
                  value={draft.speechRate}
                  onChange={(e) =>
                    patch({ speechRate: Number(e.target.value) })
                  }
                >
                  {[0.8, 0.95, 1, 1.2].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate.toLocaleString('id-ID')}×{' '}
                      {rate === 0.95
                        ? '· Natural'
                        : rate === 0.8
                          ? '· Pelan'
                          : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="sound-sample">
              <Volume2 size={22} />
              <div>
                <strong lang="en">“Hello, I am ready to start today.”</strong>
                <button className="text-link" onClick={sample} disabled={busy}>
                  <Play size={14} />
                  {busy ? 'Sedang memutar…' : 'Dengarkan contoh'}
                </button>
                <small role="status">{preview}</small>
              </div>
            </div>
            <div className="voice-defaults">
              {usesNaturalDefaults ? (
                <span>Setelan natural sudah terpilih.</span>
              ) : (
                <button
                  className="text-link"
                  onClick={() => {
                    stopVoice();
                    setPreview('');
                    patch(naturalDefaults);
                  }}
                >
                  Gunakan setelan natural
                </button>
              )}
            </div>
            <details className="recognition-settings">
              <summary>Mikrofon &amp; transkripsi (opsional)</summary>
              <p className="setting-help">
                Whisper mengubah ucapanmu menjadi tulisan. Pilih Whisper di
                perangkat hanya jika ingin transkripsi offline di pelajaran atau
                tutor.
              </p>
              <label className="setting-field">
                Transkripsi di pelajaran & tutor
                <select
                  aria-label="Transkripsi di pelajaran & tutor"
                  value={draft.sttEngine}
                  onChange={(e) =>
                    patch({
                      sttEngine: e.target.value as AppSettings['sttEngine'],
                    })
                  }
                >
                  <option value="web_speech">Pengenal suara browser</option>
                  <option value="whisper_browser">Whisper di perangkat</option>
                  <option value="local_server">Whisper di server lokal</option>
                </select>
              </label>
              <p className="setting-help">
                {draft.sttEngine === 'web_speech'
                  ? 'Izinkan mikrofon saat mulai berbicara. Browser dapat menggunakan layanan pengenal suara daring.'
                  : draft.sttEngine === 'whisper_browser'
                    ? 'Unduh model sekali saat terhubung ke internet agar transkripsi berikutnya berjalan di perangkat.'
                    : 'Rekaman dikirim ke alamat server suara milikmu untuk ditranskripsikan.'}
              </p>
              {draft.sttEngine === 'whisper_browser' && (
                <>
                  <button
                    className="quiet-button"
                    disabled={downloading || isWhisperModelLoaded()}
                    onClick={preload}
                  >
                    {isWhisperModelLoaded()
                      ? 'Model siap'
                      : 'Unduh model Whisper'}
                  </button>
                  <small role="status">{download}</small>
                </>
              )}
            </details>
            {local && (
              <label className="setting-field">
                Alamat server suara
                <input
                  type="url"
                  value={draft.localSpeechUrl}
                  placeholder={serverUrl}
                  onChange={(e) => patch({ localSpeechUrl: e.target.value })}
                />
                <small>
                  Jalankan layanan speech-engine terlebih dahulu. Untuk situs
                  publik, server perlu mengizinkan asal situs pada CORS.
                </small>
              </label>
            )}
          </>
        )}
        {section === 'study' && (
          <>
            <label className="check-setting">
              <input
                type="checkbox"
                checked={draft.openLearning}
                onChange={(e) => patch({ openLearning: e.target.checked })}
              />
              <span>
                <strong>Buka semua materi</strong>
                <small>
                  Pilih langsung salah satu dari 500 pelajaran tanpa mengubah
                  nilai atau progres.
                </small>
              </span>
            </label>
            <label className="check-setting">
              <input
                type="checkbox"
                checked={draft.unlimitedHearts}
                onChange={(e) => patch({ unlimitedHearts: e.target.checked })}
              />
              <span>
                <strong>Nyawa tak terbatas</strong>
                <small>Teruskan latihan meskipun jawabanmu keliru.</small>
              </span>
            </label>
            <label className="setting-field">
              Target poin harian
              <select
                aria-label="Target poin harian"
                value={draft.dailyXpGoal}
                onChange={(e) => patch({ dailyXpGoal: Number(e.target.value) })}
              >
                {[30, 50, 100].map((x) => (
                  <option key={x} value={x}>
                    {x} XP per hari
                  </option>
                ))}
              </select>
            </label>
            <label className="check-setting">
              <input
                type="checkbox"
                checked={draft.soundEffects}
                onChange={(e) => patch({ soundEffects: e.target.checked })}
              />
              <span>
                <strong>Efek suara latihan</strong>
              </span>
            </label>
          </>
        )}
        {section === 'ai' && (
          <>
            <h3 className="settings-subtitle">Sambungkan tutor Gemini</h3>
            <p className="setting-help">
              Kunci Gemini mengaktifkan percakapan AI, ulasan pengucapan,
              penilaian jawaban terbuka, dan latihan tambahan. Materi utama dan
              36 bank ujian bisa dibuka langsung.
            </p>
            <label className="setting-field">
              Kunci API Gemini
              <input
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={draft.geminiApiKey}
                onChange={(e) => patch({ geminiApiKey: e.target.value.trim() })}
                placeholder="Masukkan kunci pribadi"
              />
            </label>
            <label className="check-setting">
              <input
                type="checkbox"
                checked={showKey}
                onChange={(e) => setShowKey(e.target.checked)}
              />
              Tampilkan kunci
            </label>
            <p className="setting-help">
              {hasServerKey ? 'Kunci server sudah terpasang. ' : ''}Di situs
              publik, kunci pribadi tersimpan di browser ini. Saat fitur AI
              digunakan, permintaan dikirim ke Google. Koneksi internet dan
              kuota Gemini diperlukan.
            </p>
            <a
              className="text-link"
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
            >
              Kelola kunci di Google AI Studio
            </a>
          </>
        )}
      </div>
      <div className="settings-foot">
        {saveError && <span role="alert">{saveError}</span>}
        <button className="quiet-button" onClick={onClose}>
          Batal
        </button>
        <button className="button button-primary" onClick={save}>
          <Check size={16} /> Simpan pengaturan
        </button>
      </div>
    </dialog>
  );
}
