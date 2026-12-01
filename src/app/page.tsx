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
const PAGE_SIZE = 6;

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
  const practiceUrl = `${process.env.NEXT_PUBLIC_APP_BASE_PATH || ''}/practice/index.html`;
  const firstLesson = current?.id === 1 && completed === 0;
  return (
    <div className="learning-dashboard simple-home">
      <div className="simple-heading">
        <h1>Belajar hari ini</h1>
        <Link href="/profile">{completed} pelajaran selesai</Link>
      </div>
      <div className="start-options">
        <section className="start-lesson" aria-label="Pelajaranmu">
          <div className="start-meta">
            <BookOpen size={17} /> Pelajaran {current?.stageNumber ?? '…'} ·{' '}
            {current?.cefrLevel ?? '…'}
          </div>
          <h2 lang="en">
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
          {current && (
            <Link href={`/stage/${current.id}`} className="button button-lime">
              <Play size={15} fill="currentColor" />
              {firstLesson ? 'Mulai pelajaran pertama' : 'Lanjutkan belajar'}
            </Link>
          )}
        </section>
        <section className="start-speaking" aria-label="Latihan bicara">
          <div className="start-meta">
            <Headphones size={17} /> Latihan mandiri
          </div>
          <h2>Latihan bicara</h2>
          <p>Dengarkan contoh, lalu rekam dan bandingkan ucapanmu.</p>
          <div className="speaking-actions">
            <a href={practiceUrl} className="button button-primary">
              <Mic size={16} /> Mulai bicara
            </a>
            <button className="text-link" onClick={openSettings}>
              <SlidersHorizontal size={15} /> Pilih suara
            </button>
          </div>
        </section>
      </div>
      <section
        className="curriculum-section simple-path"
        aria-labelledby="curriculum-title"
      >
        <div className="path-heading">
          <div>
            <h2 id="curriculum-title">Urutan pelajaran</h2>
            <p>
              {query
                ? `${filtered.length} hasil di semua level`
                : 'Ikuti urutannya atau pilih sendiri pelajaranmu.'}
            </p>
          </div>
          <button className="text-link" onClick={() => setPlacement(true)}>
            <GraduationCap size={16} /> Cek level saya
          </button>
        </div>
        <div className="path-filters">
          <label className="level-filter">
            <span>Level</span>
            <select
              aria-label="Level pelajaran"
              value={query.trim() ? '' : unit}
              onChange={(e) => {
                setUnit(Number(e.target.value));
                setQuery('');
                setPage(0);
              }}
            >
              {query.trim() && (
                <option value="" disabled>
                  Semua level
                </option>
              )}
              {LEVELS.map((l, i) => (
                <option key={l.level} value={i + 1}>
                  {l.level} · {l.name}
                </option>
              ))}
            </select>
          </label>
          <div className="curriculum-search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Cari pelajaran"
              placeholder="Cari topik atau nomor"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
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
                const locked = s.status === 'locked' && !settings.openLearning;
                const Icon = done
                  ? Check
                  : locked
                    ? LockKeyhole
                    : isCurrent
                      ? Play
                      : null;
                const content = (
                  <>
                    <span
                      className={`path-node ${done || isCurrent ? 'highlight' : ''}`}
                    >
                      {Icon ? <Icon size={15} /> : s.stageNumber}
                    </span>
                    <span className="lesson-description">
                      <span className="lesson-kicker">
                        Tahap {s.stageNumber}
                        {done
                          ? ' · Selesai'
                          : isCurrent
                            ? ' · Pelajaranmu'
                            : ''}
                      </span>
                      <strong lang="en">{s.title}</strong>
                    </span>
                    <ChevronRight size={17} aria-hidden="true" />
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
        {!query && (
          <button
            className="path-guide text-link"
            onClick={() =>
              setGuide(
                UNIT_GUIDEBOOKS.find((g) => g.unitNumber === unit) || null,
              )
            }
          >
            <BookText size={15} /> Panduan level {LEVELS[unit - 1].level}
          </button>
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
