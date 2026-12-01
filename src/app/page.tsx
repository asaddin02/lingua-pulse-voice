'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Mic,
  Check,
  Search,
  BookText,
  Play,
  AudioWaveform,
  Headphones,
  SlidersHorizontal,
  CheckCircle2,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Volume2,
  Loader2,
  LockKeyhole,
} from 'lucide-react';
import { useApp } from '@/components/AppContext';
import { buildApiHeaders } from '@/lib/settings';
import { playPhraseAudio } from '@/lib/audio-player';
import PlacementModal from '@/components/PlacementModal';
import UnitGuidebookModal from '@/components/UnitGuidebookModal';
import { UNIT_GUIDEBOOKS, UnitGuidebook } from '@/db/seed-curriculum';

interface StageItem {
  id: number;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: string;
  stageNumber: number;
  title: string;
  grammarFocus: string;
  vocabTheme: string;
  stageType: string;
  status: 'locked' | 'unlocked' | 'completed';
  stars: number;
}
const LEVELS = [
  { level: 'A1', name: 'Langkah pertama' },
  { level: 'A2', name: 'Percakapan sehari-hari' },
  { level: 'B1', name: 'Makin mandiri' },
  { level: 'B2', name: 'Lebih percaya diri' },
  { level: 'C1', name: 'Bahasa profesional' },
  { level: 'C2', name: 'Ekspresi tanpa batas' },
];
const PAGE_SIZE = 6;
const phrase = 'Hello, I am ready to start today.';

export default function LearningPathPage() {
  const { stats, settings, activeProfileId, openSettings, refreshStats } =
    useApp();
  const [stages, setStages] = useState<StageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState(1);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [placement, setPlacement] = useState(false);
  const [guide, setGuide] = useState<UnitGuidebook | null>(null);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch('/api/stages', {
      cache: 'no-store',
      headers: buildApiHeaders(undefined, activeProfileId),
    })
      .then((r) => {
        if (!r.ok) throw new Error('Materi belum dapat dimuat.');
        return r.json();
      })
      .then((data) => {
        if (alive) {
          setStages(data.stages || []);
          setUnit(
            data.stages?.find((s: StageItem) => s.status === 'unlocked')
              ?.unitNumber || 1,
          );
          setPage(0);
        }
      })
      .catch(() => {
        if (alive) setError('Koneksi ke materi terputus. Coba muat ulang.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeProfileId, retry]);
  const filtered = useMemo(
    () =>
      stages.filter((s) =>
        query.trim()
          ? `${s.title} ${s.grammarFocus} ${s.vocabTheme} ${s.stageNumber}`
              .toLowerCase()
              .includes(query.toLowerCase().trim())
          : s.unitNumber === unit,
      ),
    [stages, unit, query],
  );
  const completed = stages.filter((s) => s.status === 'completed').length;
  const current =
    stages.find((s) => s.id === stats?.currentStageId) ||
    stages.find((s) => s.status === 'unlocked') ||
    stages[0];
  const goal = settings.dailyXpGoal;
  const today = stats?.todayXp || 0;
  const pct = Math.min(100, Math.round((today / goal) * 100));
  const practiceUrl = `${process.env.NEXT_PUBLIC_APP_BASE_PATH || ''}/practice/index.html`;
  async function listen() {
    setPlaying(true);
    setAudioError('');
    try {
      await playPhraseAudio(phrase, {
        onEnd: () => setPlaying(false),
        onError: setAudioError,
      });
    } catch {
      setPlaying(false);
      setAudioError('Suara belum tersedia. Periksa pengaturan suara.');
    }
  }
  return (
    <div className="learning-dashboard">
      <div className="dashboard-intro">
        <div>
          <p className="eyebrow">STUDIO BAHASA INGGRIS</p>
          <h1>
            Ruang belajar<span>.</span>
          </h1>
          <p>Lanjutkan pelajaranmu atau pilih topik yang ingin kamu kuasai.</p>
        </div>
        <button className="quiet-button intro-setting" onClick={openSettings}>
          <SlidersHorizontal size={16} /> Atur pengalamanmu
        </button>
      </div>
      <div className="dashboard-columns">
        <div className="dashboard-primary">
          <section className="continue-card" aria-labelledby="continue-title">
            <div className="continue-copy">
              <span className="light-eyebrow">
                <span /> PELAJARAN PILIHANMU
              </span>
              <h2 id="continue-title">
                {current?.title || 'First Greetings & Saying Hello'}
              </h2>
              <p>{current?.vocabTheme || 'Hello, hi, good morning, goodbye'}</p>
              <Link
                className="button button-lime"
                href={`/stage/${current?.id || 1}`}
              >
                <Play size={16} fill="currentColor" />
                {completed ? 'Lanjutkan belajar' : 'Mulai pelajaran pertama'}
              </Link>
              <a className="mobile-practice" href={practiceUrl}>
                <Mic size={14} /> Latihan bicara
              </a>
              <div className="hero-meta">
                <span>
                  {current?.cefrLevel || 'A1'} ·{' '}
                  {completed
                    ? `Tahap ${current?.stageNumber || 1}`
                    : 'Ramah untuk pemula'}
                </span>
                <span>Kurikulum bahasa Inggris</span>
              </div>
            </div>
            <div className="conversation-art" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="orbit orbit-three" />
              <div className="art-asterisk">✳</div>
              <div className="speech-bubble bubble-one">
                <span className="bubble-avatar">you</span>
                <span>
                  Hello, world<span className="bubble-period">.</span>
                </span>
                <span className="bubble-caption">/həˈloʊ/ · Halo</span>
              </div>
              <div className="speech-bubble bubble-two">
                <AudioWaveform size={25} />
                <span>Let’s talk.</span>
              </div>
              <span className="art-caption">ENGLISH / INDONESIA</span>
            </div>
          </section>
          <section
            className="curriculum-section"
            aria-labelledby="curriculum-title"
          >
            <div className="section-title">
              <div>
                <p className="eyebrow">KURIKULUM</p>
                <h2 id="curriculum-title">Pilih langkah berikutnya</h2>
              </div>
              <span className="subtle-label">
                {stages.length || 500} pelajaran · A1–C2
              </span>
            </div>
            <div
              className="level-tabs"
              role="group"
              aria-label="Pilih level bahasa Inggris"
            >
              {LEVELS.map((l, i) => (
                <button
                  key={l.level}
                  aria-pressed={unit === i + 1 && !query}
                  onClick={() => {
                    setUnit(i + 1);
                    setQuery('');
                    setPage(0);
                  }}
                  className={unit === i + 1 && !query ? 'selected' : ''}
                >
                  <b>{l.level}</b>
                  <span>
                    {i === 0
                      ? 'Pemula'
                      : i === 1
                        ? 'Dasar'
                        : i === 2
                          ? 'Menengah'
                          : i === 3
                            ? 'Lanjutan'
                            : i === 4
                              ? 'Mahir'
                              : 'Ahli'}
                  </span>
                </button>
              ))}
            </div>
            <div className="curriculum-toolbar">
              <div className="unit-label">
                <span className="unit-number">
                  {String(unit).padStart(2, '0')}
                </span>
                <div>
                  <h3>{query ? 'Hasil pencarian' : LEVELS[unit - 1].name}</h3>
                  <span>
                    {query
                      ? `${filtered.length} pelajaran ditemukan`
                      : settings.openLearning
                        ? 'Semua materi terbuka. Mulai dari mana saja.'
                        : 'Ikuti urutan untuk membangun fondasi.'}
                  </span>
                </div>
              </div>
              <button
                className="quiet-button"
                onClick={() =>
                  setGuide(
                    UNIT_GUIDEBOOKS.find((g) => g.unitNumber === unit) || null,
                  )
                }
              >
                <BookText size={16} /> Panduan
              </button>
            </div>
            <label className="curriculum-search">
              <Search size={17} />
              <input
                aria-label="Cari pelajaran"
                placeholder="Cari topik, tata bahasa, atau nomor pelajaran…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
              {query && (
                <button
                  onClick={() => {
                    setQuery('');
                    setPage(0);
                  }}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              )}
            </label>
            {loading ? (
              <div className="lesson-empty" role="status">
                <Loader2 className="animate-spin" size={23} />
                Menyiapkan ruang belajarmu…
              </div>
            ) : error ? (
              <div className="lesson-empty" role="alert">
                {error}
                <button
                  className="button button-primary"
                  onClick={() => setRetry((r) => r + 1)}
                >
                  Coba lagi
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="lesson-empty">
                <Search size={25} />
                <strong>Belum ada materi yang cocok.</strong>
                <span>
                  Coba kata lain seperti “greetings”, “travel”, atau “10”.
                </span>
              </div>
            ) : (
              <div className="lesson-list">
                {filtered
                  .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
                  .map((s) => {
                    const isCurrent = s.id === current?.id;
                    const done = s.status === 'completed';
                    const locked =
                      s.status === 'locked' && !settings.openLearning;
                    const Icon = done
                      ? Check
                      : s.stageType === 'speaking_drill'
                        ? Mic
                        : BookOpen;
                    const content = (
                      <>
                        <span
                          className={`lesson-icon ${done ? 'done' : isCurrent ? 'current' : ''}`}
                        >
                          <Icon size={19} strokeWidth={1.7} />
                        </span>
                        <span className="lesson-description">
                          <span className="lesson-kicker">
                            TAHAP {String(s.stageNumber).padStart(2, '0')}
                            <span>·</span>
                            {s.stageType === 'speaking_drill'
                              ? 'SPEAKING'
                              : s.stageType === 'boss_roleplay'
                                ? 'ROLEPLAY'
                                : 'LESSON'}
                          </span>
                          <strong>{s.title}</strong>
                          <span className="lesson-topic">{s.grammarFocus}</span>
                        </span>
                        <span className="lesson-action">
                          {done ? (
                            <span className="done-label">
                              Selesai <CheckCircle2 size={15} />
                            </span>
                          ) : locked ? (
                            <LockKeyhole size={18} />
                          ) : isCurrent ? (
                            <span className="start-label">
                              Mulai <Play size={13} fill="currentColor" />
                            </span>
                          ) : (
                            <Play size={16} />
                          )}
                        </span>
                      </>
                    );
                    return locked ? (
                      <button
                        key={s.id}
                        className="lesson-row"
                        onClick={openSettings}
                        aria-label={`${s.title}, atur akses materi`}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        key={s.id}
                        className={`lesson-row ${isCurrent ? 'recommended' : ''}`}
                        href={`/stage/${s.id}`}
                      >
                        {content}
                      </Link>
                    );
                  })}
              </div>
            )}
            {!loading && filtered.length > 0 && (
              <div className="lesson-pagination">
                <span>
                  {page * PAGE_SIZE + 1}–
                  {Math.min((page + 1) * PAGE_SIZE, filtered.length)} dari{' '}
                  {filtered.length} pelajaran
                </span>
                <div>
                  <button
                    className="icon-button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                    aria-label="Pelajaran sebelumnya"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    className="icon-button"
                    disabled={(page + 1) * PAGE_SIZE >= filtered.length}
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Pelajaran berikutnya"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </section>
          <section className="discovery-grid" aria-label="Cara belajar lainnya">
            <Link href="/review" className="discovery-card">
              <span className="discovery-icon">
                <RotateCcw size={22} />
              </span>
              <div>
                <h3>Buat lebih melekat.</h3>
                <p>Ulangi kata yang perlu dilatih lagi.</p>
              </div>
            </Link>
            <Link href="/tests" className="discovery-card">
              <span className="discovery-icon lavender">
                <GraduationCap size={24} />
              </span>
              <div>
                <h3>Kenali kemampuanmu.</h3>
                <p>Jelajahi 36 latihan ujian.</p>
              </div>
            </Link>
          </section>
        </div>
        <aside className="dashboard-secondary">
          <section className="daily-card">
            <div className="section-title">
              <h2>Ritme belajarmu</h2>
              <span className="today-pill">Hari ini</span>
            </div>
            <div className="daily-progress">
              <div
                className="progress-ring"
                style={
                  { '--progress': `${pct * 3.6}deg` } as React.CSSProperties
                }
              >
                <div>
                  <strong>
                    {today}
                    <span>/{goal}</span>
                  </strong>
                  <small>XP HARI INI</small>
                </div>
              </div>
              <div className="daily-copy">
                <strong>
                  {pct >= 100 ? 'Target tercapai!' : 'Target harian'}
                </strong>
                <p>
                  {pct >= 100
                    ? 'Nikmati progresmu. Kamu boleh lanjut jika ingin.'
                    : 'Kumpulkan poin dengan menyelesaikan pelajaran.'}
                </p>
              </div>
            </div>
            <div className="daily-stats">
              <div>
                <strong>
                  {completed}
                  <span> / {stages.length || 500}</span>
                </strong>
                <span>Pelajaran selesai</span>
              </div>
              <div>
                <strong>{stats?.detectedCefr || 'A1'}</strong>
                <span>Level saat ini</span>
              </div>
            </div>
            <Link href="/profile" className="text-link">
              Lihat progres belajarmu
            </Link>
          </section>
          <section className="speaking-card">
            <div className="speaking-heading">
              <span className="eyebrow">STUDIO SUARA</span>
              <Headphones size={19} />
            </div>
            <h2>
              Latih <em>bicaramu.</em>
            </h2>
            <p>Dengarkan contoh, lalu rekam kalimat yang sama.</p>
            <div
              className={`voice-wave ${playing ? 'playing' : ''}`}
              aria-hidden="true"
            >
              {Array.from({ length: 33 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    height: `${12 + Math.abs(Math.sin(i * 1.8) * Math.sin(i * 0.24)) * 44}px`,
                    animationDelay: `${i * 0.04}s`,
                  }}
                />
              ))}
            </div>
            <div className="phrase-example">
              <span>CONTOH · A1</span>
              <p>“{phrase}”</p>
              <button className="text-link" disabled={playing} onClick={listen}>
                {playing ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Volume2 size={15} />
                )}
                {playing ? 'Sedang memutar…' : 'Dengarkan contoh'}
              </button>
              {audioError && <small role="alert">{audioError}</small>}
            </div>
            <a className="button button-primary" href={practiceUrl}>
              <Mic size={17} /> Latihan bicara
            </a>
            <button className="speaking-settings" onClick={openSettings}>
              <SlidersHorizontal size={14} /> Sesuaikan suara & kecepatan
            </button>
          </section>
          <button className="quiet-button" onClick={() => setPlacement(true)}>
            <GraduationCap size={18} /> Tes penempatan adaptif
          </button>
        </aside>
      </div>
      <PlacementModal
        isOpen={placement}
        targetUnitNumber={unit}
        targetUnitTitle={LEVELS[unit - 1].name}
        onClose={() => setPlacement(false)}
        onUnlocked={() => {
          setRetry((r) => r + 1);
          refreshStats();
        }}
      />
      <UnitGuidebookModal guidebook={guide} onClose={() => setGuide(null)} />
    </div>
  );
}
