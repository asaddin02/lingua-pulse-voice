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
  Heart,
  Gem,
  Menu,
  X,
  ChevronDown,
  Headphones,
  MessagesSquare,
} from 'lucide-react';
import { useApp } from './AppContext';

type NavItem = { href: string; label: string; icon: React.ElementType; tag?: string };
const learn: NavItem[] = [
  { href: '/', label: 'Ruang belajar', icon: BookOpen },
  { href: '/review', label: 'Ulangi & ingat', icon: BookMarked },
  { href: '/tests', label: 'Persiapan ujian', icon: GraduationCap },
];
const voice: NavItem[] = [
  { href: '/live', label: 'Tutor percakapan', icon: MessagesSquare, tag: 'AI' },
  { href: '/phonemes', label: 'Studio pelafalan', icon: AudioWaveform },
];
const progress: NavItem[] = [
  { href: '/quests', label: 'Misi & pencapaian', icon: Trophy },
  { href: '/profile', label: 'Progres & profil', icon: ChartNoAxesCombined },
];
const navigation = [...learn, ...voice, ...progress];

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
  const close = () => setMenuOpen(false);
  const dark = settings.theme === 'dark';

  const item = ({ href, label, icon: Icon, tag }: NavItem) => (
    <Link
      key={href}
      href={href}
      title={label}
      data-testid={`nav-${href === '/' ? 'home' : href.slice(1)}`}
      aria-current={active(href) ? 'page' : undefined}
      className={`studio-nav-link ${active(href) ? 'active' : ''}`}
      onClick={close}
    >
      <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
      <span>{label}</span>
      {tag && <small>{tag}</small>}
    </Link>
  );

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
          onClick={close}
        />
      )}
      <aside className={`studio-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <Link href="/" className="studio-logo" onClick={close} data-testid="brand-logo">
          <span className="logo-symbol">
            <AudioWaveform size={22} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span>
            lingua<span className="logo-light">pulse</span>
          </span>
        </Link>
        <button
          className="mobile-close icon-button"
          aria-label="Tutup menu"
          onClick={close}
        >
          <X size={20} />
        </button>
        <nav aria-label="Navigasi utama" className="studio-nav">
          {learn.map(item)}
          <div className="nav-caption">SUARA</div>
          <a
            className="studio-nav-link"
            href={practiceUrl}
            title="Latihan bicara"
            data-testid="nav-practice"
          >
            <Headphones size={20} strokeWidth={1.9} aria-hidden="true" />
            <span>Latihan bicara</span>
          </a>
          {voice.map(item)}
          <div className="nav-caption">PERKEMBANGAN</div>
          {progress.map(item)}
        </nav>
        <div className="sidebar-bottom">
          <button
            className="studio-nav-link"
            title="Pengaturan"
            data-testid="nav-settings"
            onClick={() => {
              openSettings();
              close();
            }}
          >
            <Settings size={20} strokeWidth={1.9} aria-hidden="true" />
            <span>Pengaturan</span>
          </button>
          <div className="sidebar-profile">
            <span className="profile-avatar" aria-hidden="true">
              {profile?.name?.slice(0, 1).toUpperCase() || 'L'}
            </span>
            <div>
              <label htmlFor="active-profile">Profil belajar</label>
              <div className="profile-select">
                <select
                  id="active-profile"
                  data-testid="profile-switcher"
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
              data-testid="menu-toggle"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>
            <strong data-testid="page-title">{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="stat-pill streak" data-testid="streak-stat" title="Hari beruntun">
              <Flame size={17} aria-hidden="true" />
              <b>{stats?.streakDays ?? 0}</b>
              <span className="streak-word">hari</span>
              <span className="sr-only">beruntun</span>
            </span>
            <span className="stat-pill hearts" data-testid="hearts-stat" title="Nyawa">
              <Heart size={16} aria-hidden="true" />
              <b>{settings.unlimitedHearts ? '∞' : (stats?.hearts ?? 5)}</b>
              <span className="sr-only">nyawa</span>
            </span>
            <span className="stat-pill gems" data-testid="gems-stat" title="Permata">
              <Gem size={16} aria-hidden="true" />
              <b>{stats?.gems ?? 0}</b>
              <span className="sr-only">permata</span>
            </span>
            <button
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              data-testid="theme-toggle"
              aria-label={dark ? 'Gunakan tema terang' : 'Gunakan tema gelap'}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              className="icon-button"
              onClick={openSettings}
              data-testid="open-settings"
              aria-label="Buka pengaturan"
            >
              <Settings size={19} />
            </button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="studio-main">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>
      <nav className="mobile-bottom" aria-label="Navigasi seluler">
        <Link href="/" className={active('/') ? 'active' : ''} data-testid="tab-home">
          <BookOpen size={21} aria-hidden="true" />
          <span>Belajar</span>
        </Link>
        <a href={practiceUrl} data-testid="tab-practice">
          <Mic size={21} aria-hidden="true" />
          <span>Bicara</span>
        </a>
        <Link href="/review" className={active('/review') ? 'active' : ''} data-testid="tab-review">
          <BookMarked size={21} aria-hidden="true" />
          <span>Ulangi</span>
        </Link>
        <Link href="/quests" className={active('/quests') ? 'active' : ''} data-testid="tab-quests">
          <Trophy size={21} aria-hidden="true" />
          <span>Misi</span>
        </Link>
        <Link href="/profile" className={active('/profile') ? 'active' : ''} data-testid="tab-profile">
          <ChartNoAxesCombined size={21} aria-hidden="true" />
          <span>Progres</span>
        </Link>
      </nav>
    </div>
  );
}
