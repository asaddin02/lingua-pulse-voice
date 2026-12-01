'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AudioWaveform,
  BookOpen,
  Mic,
  GraduationCap,
  BookMarked,
  ChartNoAxesCombined,
  Trophy,
  Settings,
  Moon,
  Sun,
  Flame,
  Menu,
  X,
  ChevronDown,
  Headphones,
} from 'lucide-react';
import { useApp } from './AppContext';

const navigation = [
  { href: '/', label: 'Ruang belajar', icon: BookOpen },
  { href: '/live', label: 'Tutor percakapan', icon: Mic },
  { href: '/phonemes', label: 'Studio pelafalan', icon: AudioWaveform },
  { href: '/tests', label: 'Persiapan ujian', icon: GraduationCap },
  { href: '/review', label: 'Ulangi & ingat', icon: BookMarked },
  { href: '/quests', label: 'Misi & pencapaian', icon: Trophy },
  { href: '/profile', label: 'Progres & profil', icon: ChartNoAxesCombined },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    stats,
    profiles,
    activeProfileId,
    switchProfile,
    settings,
    openSettings,
    toggleTheme,
  } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const active = (href: string) =>
    href === '/'
      ? pathname === '/' || pathname.startsWith('/stage/')
      : pathname.startsWith(href);
  const profile = profiles.find((p) => p.id === activeProfileId);
  const title =
    navigation.find((n) => active(n.href))?.label || 'Ruang belajar';
  const practiceUrl = `${process.env.NEXT_PUBLIC_APP_BASE_PATH || ''}/practice/index.html`;

  return (
    <div className="studio-app">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Lewati ke konten
      </a>
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Tutup navigasi"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`studio-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <Link
          href="/"
          className="studio-logo"
          onClick={() => setMenuOpen(false)}
        >
          <span className="logo-symbol">
            <AudioWaveform size={25} />
          </span>
          <span>
            lingua<span className="logo-light">pulse</span>
            <small>STUDIO BAHASA INGGRIS</small>
          </span>
        </Link>
        <button
          className="mobile-close icon-button"
          aria-label="Tutup menu"
          onClick={() => setMenuOpen(false)}
        >
          <X size={20} />
        </button>
        <div className="nav-caption">MENU BELAJAR</div>
        <nav aria-label="Navigasi utama" className="studio-nav">
          <Link
            href="/"
            aria-current={active('/') ? 'page' : undefined}
            className={`studio-nav-link ${active('/') ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            <BookOpen size={19} />
            <span>Ruang belajar</span>
          </Link>
          <a className="studio-nav-link" href={practiceUrl}>
            <Headphones size={19} />
            <span>Latihan bicara</span>
          </a>
          {navigation.slice(1).map(({ href, label, icon: Icon }, index) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? 'page' : undefined}
              className={`studio-nav-link ${active(href) ? 'active' : ''} ${index === 3 ? 'nav-separator' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} strokeWidth={1.7} />
              <span>{label}</span>
              {href === '/live' && <small>AI</small>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className="studio-nav-link"
            onClick={() => {
              openSettings();
              setMenuOpen(false);
            }}
          >
            <Settings size={19} strokeWidth={1.7} />
            <span>Pengaturan</span>
          </button>
          <div className="sidebar-profile">
            <span className="profile-avatar">{profile?.avatar || 'L'}</span>
            <div>
              <label htmlFor="active-profile">Profil belajar</label>
              <div className="profile-select">
                <select
                  id="active-profile"
                  value={activeProfileId}
                  onChange={(e) => switchProfile(Number(e.target.value))}
                >
                  {profiles.length ? (
                    profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  ) : (
                    <option value={1}>Pelajar</option>
                  )}
                </select>
                <ChevronDown size={14} />
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="studio-workspace">
        <header className="studio-topbar">
          <div className="topbar-location">
            <button
              className="menu-toggle icon-button"
              aria-label="Buka menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span className="breadcrumb-brand">LinguaPulse</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="streak-label">
              <Flame size={18} /> <b>{stats?.streakDays ?? 0}</b>
              <span> hari beruntun</span>
            </span>
            <span className="topbar-divider" />
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={
                settings.theme === 'dark'
                  ? 'Gunakan tema terang'
                  : 'Gunakan tema gelap'
              }
            >
              {settings.theme === 'dark' ? (
                <Sun size={19} />
              ) : (
                <Moon size={19} />
              )}
            </button>
            <button
              className="icon-button"
              onClick={openSettings}
              aria-label="Buka pengaturan"
            >
              <Settings size={19} />
            </button>
            <Link
              href="/profile"
              className="topbar-avatar"
              aria-label="Buka profil"
            >
              {profile?.name?.slice(0, 1).toUpperCase() || 'L'}
            </Link>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="studio-main">
          {children}
        </main>
      </div>
      <nav className="mobile-bottom" aria-label="Navigasi seluler">
        <Link href="/" className={active('/') ? 'active' : ''}>
          <BookOpen size={20} />
          <span>Belajar</span>
        </Link>
        <a href={practiceUrl}>
          <Mic size={20} />
          <span>Bicara</span>
        </a>
        <Link href="/review" className={active('/review') ? 'active' : ''}>
          <BookMarked size={20} />
          <span>Ulangi</span>
        </Link>
        <Link href="/profile" className={active('/profile') ? 'active' : ''}>
          <ChartNoAxesCombined size={20} />
          <span>Progres</span>
        </Link>
      </nav>
    </div>
  );
}
