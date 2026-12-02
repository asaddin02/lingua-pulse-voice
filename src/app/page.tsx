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
  Headphones,
  SlidersHorizontal,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LockKeyhole,
  BookMarked,
  AudioWaveform,
  MessagesSquare,
  Star,
  Swords,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '@/components/AppContext';
import { buildApiHeaders } from '@/lib/settings';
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
const PAGE_SIZE = 8;
const ROW = 96;
const SWAY = [0, 1, 2, 3, 2, 1];
const WAVE = [30, 55, 80, 45, 95, 60, 35, 75, 50, 88, 40, 66, 28, 52, 78, 44];

function Shortcut(props: { href: string; icon: React.ElementType; tone: string; title: string; note: string; testid: string }) {
  const Icon = props.icon;
  return (
    <Link href={props.href} data-testid={props.testid} style={{ '--tone': props.tone } as React.CSSProperties}>
      <Icon size={22} aria-hidden="true" />
      <span>
        {props.title}
        <small>{props.note}</small>
      </span>
    </Link>
  );
}

export default function LearningPathPage() {
  const { stats, settings, profiles, activeProfileId, openSettings, refreshStats } =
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
  const [greeting, setGreeting] = useState('Halo');
  const [step, setStep] = useState(52);

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam');
    const narrow = window.matchMedia('(max-width: 520px)');
    const fit = () => setStep(narrow.matches ? 14 : 52);
    fit();
    narrow.addEventListener('change', fit);
    return () => narrow.removeEventListener('change', fit);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    setStages([]);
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

  const searching = Boolean(query.trim());
  const filtered = useMemo(
    () =>
      stages.filter((s) =>
        searching
          ? `${s.title} ${s.grammarFocus} ${s.vocabTheme} ${s.stageNumber}`
              .toLowerCase()
              .includes(query.toLowerCase().trim())
          : s.unitNumber === unit,
      ),
    [stages, unit, query, searching],
  );
  const levelProgress = useMemo(
    () =>
      LEVELS.map((_, i) => {
        const inLevel = stages.filter((s) => s.unitNumber === i + 1);
        return { total: inLevel.length, done: inLevel.filter((s) => s.status === 'completed').length };
      }),
    [stages],
  );
  const completed = stages.filter((s) => s.status === 'completed').length;
  const current =
    stages.find((s) => s.id === stats?.currentStageId) ||
    stages.find((s) => s.status === 'unlocked') ||
    stages[0];
  const currentId = current?.id;
  const currentUnit = current?.unitNumber;

  // Open the chapter that holds the learner's current lesson.
  useEffect(() => {
    if (!stages.length) return;
    const position = stages.filter((s) => s.unitNumber === unit).findIndex((s) => s.id === currentId);
    setPage(currentUnit === unit && position > 0 ? Math.floor(position / PAGE_SIZE) : 0);
  }, [unit, stages, currentId, currentUnit]);

  const practiceUrl = `${process.env.NEXT_PUBLIC_APP_BASE_PATH || ''}/practice/index.html`;
  const firstLesson = current?.id === 1 && completed === 0;
  const name = profiles.find((p) => p.id === activeProfileId)?.name;
  const goal = stats?.dailyXpGoal ?? settings.dailyXpGoal ?? 50;
  const todayXp = stats?.todayXp ?? 0;
  const goalPct = Math.min(100, Math.round((todayXp / Math.max(1, goal)) * 100));
  const mine = current ? levelProgress[current.unitNumber - 1] : null;
  const chapters = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const selected = levelProgress[unit - 1];
  const x = (i: number) => 30 + SWAY[i % SWAY.length] * step;
  const y = (i: number) => i * ROW + ROW / 2;

  return (
    <div className="lp-page" data-testid="home-page">
      <header className="home-greet">
        <p className="eyebrow">Belajar hari ini</p>
        <h1 data-testid="home-greeting">
          {greeting}
          {name ? `, ${name}` : ''}. <em>Ready when you are.</em>
        </h1>
        <p>
          {goalPct >= 100
            ? 'Target harianmu tercapai. Satu pelajaran lagi akan memperkuat ingatanmu.'
            : todayXp > 0
              ? `Tinggal ${goal - todayXp} XP lagi untuk mencapai target hari ini.`
              : 'Satu pelajaran singkat cukup untuk memulai hari ini.'}
        </p>
      </header>

      <div className="home-grid">
        <section className="continue-card" aria-label="Pelajaranmu" data-testid="continue-card">
          <div className="continue-wave wave-bars" aria-hidden="true">
            {WAVE.concat(WAVE).map((h, i) => (
              <span key={i} style={{ '--h': `${h}%`, width: 10 } as React.CSSProperties} />
            ))}
          </div>
          <div className="continue-meta">
            <BookOpen size={16} aria-hidden="true" /> Pelajaran {current?.stageNumber ?? '…'} ·{' '}
            {current?.cefrLevel ?? '…'}
          </div>
          <h2 lang="en" data-testid="continue-title">
            {current?.title ??
              (loading ? 'Memuat pelajaran…' : 'Pelajaran belum tersedia')}
          </h2>
          {current && (
            <p>
              {firstLesson
                ? 'Belajar menyapa dan memperkenalkan diri.'
                : current.vocabTheme}
            </p>
          )}
          <div className="continue-foot">
            {current && (
              <Link href={`/stage/${current.id}`} className="button button-ink" data-testid="continue-learning-btn">
                <Play size={15} fill="currentColor" aria-hidden="true" />
                {firstLesson ? 'Mulai pelajaran pertama' : 'Lanjutkan belajar'}
              </Link>
            )}
            {mine && mine.total > 0 && (
              <div className="level-progress" data-testid="level-progress">
                {mine.done} dari {mine.total} pelajaran {current?.cefrLevel} selesai
                <div>
                  <i style={{ width: `${(mine.done / mine.total) * 100}%` }} />
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="panel" aria-label="Target harian" data-testid="daily-goal-card">
          <h2>Target harian</h2>
          <div className="today-row">
            <div className="progress-ring" style={{ '--progress': `${goalPct}%` } as React.CSSProperties}>
              <div>
                <strong data-testid="today-xp">{todayXp}</strong>
                <small>/ {goal} XP</small>
              </div>
            </div>
            <p>
              <b>{goalPct >= 100 ? 'Tercapai' : `${goalPct}% tercapai`}</b>
              Setiap soal yang kamu jawab menambah XP.
            </p>
          </div>
          <div className="today-facts">
            <span>
              <b data-testid="streak-days">{stats?.streakDays ?? 0}</b> hari beruntun
            </span>
            <Link href="/profile" data-testid="completed-lessons-link" className="contents">
              <span>
                <b>{completed}</b> pelajaran selesai
              </span>
            </Link>
          </div>
        </section>

        <section className="panel speak-card" aria-label="Latihan bicara" data-testid="speaking-card">
          <div className="wave-bars" aria-hidden="true">
            {WAVE.map((h, i) => (
              <span key={i} style={{ '--h': `${h}%` } as React.CSSProperties} />
            ))}
          </div>
          <h2>Latihan bicara</h2>
          <p>Dengarkan contoh, lalu rekam dan bandingkan ucapanmu.</p>
          <div className="speak-actions">
            <a href={practiceUrl} className="button button-ink" data-testid="start-speaking-btn">
              <Mic size={16} aria-hidden="true" /> Mulai bicara
            </a>
            <button className="text-link" onClick={openSettings} data-testid="choose-voice-btn">
              <SlidersHorizontal size={15} aria-hidden="true" /> Pilih suara
            </button>
          </div>
        </section>
      </div>

      <nav className="shortcut-row" aria-label="Latihan lain">
        <Shortcut href="/review" icon={BookMarked} tone="var(--coral-strong)" title="Ulangi & ingat" note="Perbaiki jawaban yang keliru" testid="shortcut-review" />
        <Shortcut href="/phonemes" icon={AudioWaveform} tone="var(--aqua-strong)" title="Studio pelafalan" note="Bedakan bunyi yang mirip" testid="shortcut-phonemes" />
        <Shortcut href="/live" icon={MessagesSquare} tone="var(--primary-strong)" title="Tutor percakapan" note="Ngobrol bebas dengan AI" testid="shortcut-live" />
        <Shortcut href="/tests" icon={GraduationCap} tone="var(--sun-ink)" title="Persiapan ujian" note="36 paket latihan" testid="shortcut-tests" />
      </nav>

      <section className="journey" aria-labelledby="curriculum-title">
        <div className="journey-head">
          <div>
            <h2 id="curriculum-title">Perjalanan belajarmu</h2>
            <p>
              {searching
                ? `${filtered.length} hasil di semua level`
                : 'Ikuti urutannya atau pilih sendiri pelajaranmu.'}
            </p>
          </div>
          <div className="curriculum-search" style={{ flex: '0 1 320px' }}>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari pelajaran"
              data-testid="lesson-search-input"
              placeholder="Cari topik atau nomor"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
        </div>

        <div className="level-tabs" role="group" aria-label="Level pelajaran">
          {LEVELS.map((l, i) => {
            const p = levelProgress[i];
            return (
              <button
                key={l.level}
                data-testid={`level-tab-${l.level}`}
                aria-pressed={!searching && unit === i + 1}
                onClick={() => {
                  setUnit(i + 1);
                  setQuery('');
                }}
              >
                <b>{l.level}</b>
                <span>{p.total ? `${p.done}/${p.total} selesai` : l.name}</span>
                <i style={{ width: p.total ? `${(p.done / p.total) * 100}%` : 0 }} />
              </button>
            );
          })}
        </div>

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
              data-testid="retry-load-btn"
              onClick={() => setRetry((r) => r + 1)}
            >
              Coba lagi
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="lesson-empty" data-testid="no-lessons">
            <Search size={25} />
            <strong>Belum ada materi yang cocok.</strong>
            <span>
              Coba kata lain seperti “greetings”, “travel”, atau “10”.
            </span>
          </div>
        ) : (
          <div className="journey-body" style={searching ? { gridTemplateColumns: '1fr' } : undefined}>
            <div>
              <div className="chapter-bar">
                <span data-testid="chapter-label">
                  {searching ? 'Hasil' : `Bagian ${page + 1} dari ${chapters}`} · pelajaran{' '}
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)}
                </span>
                <div>
                  <button
                    className="icon-button"
                    disabled={page === 0}
                    data-testid="chapter-prev-btn"
                    onClick={() => setPage((p) => p - 1)}
                    aria-label="Pelajaran sebelumnya"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    className="icon-button"
                    disabled={page + 1 >= chapters}
                    data-testid="chapter-next-btn"
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Pelajaran berikutnya"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>

              {searching ? (
                <div className="result-list" data-testid="search-results">
                  {visible.map((s) => {
                    const locked = s.status === 'locked' && !settings.openLearning;
                    const body = (
                      <>
                        <span className="lv">{s.cefrLevel}</span>
                        <span className="t" lang="en">
                          {s.title}
                          <small lang="id">
                            Tahap {s.stageNumber}
                            {s.status === 'completed' ? ' · Selesai' : locked ? ' · Terkunci' : ''}
                          </small>
                        </span>
                        {locked ? <LockKeyhole size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
                      </>
                    );
                    return locked ? (
                      <button key={s.id} className="result-row" onClick={openSettings} aria-label={`${s.title}, atur akses materi`}>
                        {body}
                      </button>
                    ) : (
                      <Link key={s.id} className="result-row" href={`/stage/${s.id}`} data-testid={`stage-link-${s.id}`}>
                        {body}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="path" style={{ '--row': `${ROW}px` } as React.CSSProperties} data-testid="learning-path">
                  <svg className="path-line" width="100%" height={visible.length * ROW} aria-hidden="true">
                    {visible.slice(1).map((s, k) => {
                      const i = k + 1;
                      const walked = visible[k].status === 'completed' && (s.status === 'completed' || s.id === currentId);
                      return (
                        <path
                          key={s.id}
                          className={walked ? 'walked' : ''}
                          d={`M ${x(k)} ${y(k)} C ${x(k)} ${y(k) + ROW / 2}, ${x(i)} ${y(i) - ROW / 2}, ${x(i)} ${y(i)}`}
                        />
                      );
                    })}
                  </svg>
                  {visible.map((s, i) => {
                    const isCurrent = s.id === currentId;
                    const done = s.status === 'completed';
                    const locked = s.status === 'locked' && !settings.openLearning;
                    const state = done ? 'done' : isCurrent ? 'current' : locked ? 'locked' : 'open';
                    const content = (
                      <>
                        <span className="path-node">
                          {done ? (
                            <Check size={26} strokeWidth={3} aria-hidden="true" />
                          ) : locked ? (
                            <LockKeyhole size={20} aria-hidden="true" />
                          ) : isCurrent ? (
                            <Play size={24} fill="currentColor" aria-hidden="true" />
                          ) : s.stageType === 'speaking_drill' ? (
                            <Mic size={22} aria-hidden="true" />
                          ) : s.stageType === 'boss_roleplay' ? (
                            <Swords size={22} aria-hidden="true" />
                          ) : (
                            s.stageNumber
                          )}
                        </span>
                        <span className="path-label">
                          <span className="path-kicker">
                            Tahap {s.stageNumber}
                            {s.stageType === 'speaking_drill' ? ' · Latihan bicara' : s.stageType === 'boss_roleplay' ? ' · Percakapan' : ''}
                            {done && ' · Selesai'}
                            {done && s.stars > 0 && (
                              <span className="stars" aria-label={`${s.stars} bintang`}>
                                {Array.from({ length: s.stars }, (_, n) => (
                                  <Star key={n} size={13} fill="currentColor" aria-hidden="true" />
                                ))}
                              </span>
                            )}
                            {isCurrent && !done && <span className="here">Pelajaranmu</span>}
                          </span>
                          <strong lang="en">{s.title}</strong>
                        </span>
                      </>
                    );
                    const style = { paddingLeft: SWAY[i % SWAY.length] * step };
                    return locked ? (
                      <button
                        key={s.id}
                        className={`path-step ${state}`}
                        style={style}
                        onClick={openSettings}
                        aria-label={`${s.title}, terkunci. Atur akses materi`}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        key={s.id}
                        className={`path-step ${state}`}
                        style={style}
                        href={`/stage/${s.id}`}
                        data-testid={`stage-link-${s.id}`}
                      >
                        {content}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {!searching && (
              <aside className="journey-aside">
                <div className="level-card" data-testid="level-card">
                  <div className="big">{LEVELS[unit - 1].level}</div>
                  <h3>{LEVELS[unit - 1].name}</h3>
                  <p>
                    {selected.done} dari {selected.total} pelajaran selesai
                  </p>
                  <div className="links">
                    <button
                      className="text-link"
                      data-testid="level-guide-btn"
                      onClick={() =>
                        setGuide(UNIT_GUIDEBOOKS.find((g) => g.unitNumber === unit) || null)
                      }
                    >
                      <BookText size={15} aria-hidden="true" /> Panduan level {LEVELS[unit - 1].level}
                    </button>
                    <button className="text-link" onClick={() => setPlacement(true)} data-testid="placement-btn">
                      <GraduationCap size={16} aria-hidden="true" /> Cek level saya
                    </button>
                    <a className="text-link" href={practiceUrl}>
                      <Headphones size={15} aria-hidden="true" /> Latihan bicara mandiri
                    </a>
                  </div>
                </div>
                <div className="legend" aria-hidden="true">
                  <span><i className="d" /> Selesai</span>
                  <span><i className="c" /> Pelajaranmu sekarang</span>
                  <span><i /> Bisa dibuka</span>
                  <span><i className="l" /> Terkunci</span>
                </div>
              </aside>
            )}
          </div>
        )}
      </section>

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
