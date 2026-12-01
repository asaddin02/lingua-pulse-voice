'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppSettings } from '@/lib/types';
import { CefrPlusLevel } from '@/db/schema';
import {
  buildApiHeaders,
  DEFAULT_SETTINGS,
  loadActiveProfileId,
  loadSettings,
  saveActiveProfileId,
  saveSettings,
} from '@/lib/settings';
import SettingsModal from './SettingsModal';

export interface ProfileSummary {
  id: number;
  name: string;
  avatar: string;
  timezone: string;
  xp: number;
  streakDays: number;
  detectedCefr: CefrPlusLevel;
}

export interface UserStatsData {
  id: number;
  profileId: number;
  detectedCefr: CefrPlusLevel;
  estimatedIeltsBand: number;
  estimatedToeflScore: number;
  xp: number;
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string | null;
  timezone: string;
  dailyXpGoal: number;
  todayXp: number;
  currentStageId: number;
  hearts: number;
  maxHearts: number;
  nextHeartRegenMinutes?: number | null;
  gems: number;
  streakFreezes: number;
  xpBoostUntil: string | null;
  pronunciationScore: number;
  intonationScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabScore: number;
  totalSpeakingTurns: number;
  phonemeDrillsCompleted: number;
  srsReviewsCompleted: number;
}

interface AppContextValue {
  stats: UserStatsData | null;
  profiles: ProfileSummary[];
  activeProfileId: number;
  switchProfile: (profileId: number) => Promise<void>;
  refreshProfiles: () => Promise<void>;
  refreshStats: () => Promise<void>;
  settings: AppSettings;
  updateSettings: (next: AppSettings) => void;
  openSettings: () => void;
  toggleTheme: () => void;
  hasServerAiKey: boolean;
  hasAiKey: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [stats, setStats] = useState<UserStatsData | null>(null);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<number>(1);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasServerAiKey, setHasServerAiKey] = useState(false);

  const refreshStats = useCallback(async (overrideProfileId?: number, overrideSettings?: AppSettings) => {
    try {
      const pid = overrideProfileId ?? loadActiveProfileId();
      const s = overrideSettings ?? loadSettings();
      const res = await fetch('/api/stats', {
        cache: 'no-store',
        headers: buildApiHeaders(s, pid),
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch {
      // ignore offline transient
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    try {
      const pid = loadActiveProfileId();
      const res = await fetch('/api/profiles', {
        cache: 'no-store',
        headers: { 'x-profile-id': String(pid) },
      });
      if (res.ok) {
        const data = await res.json();
        setProfiles(data.profiles || []);
        if (data.activeProfileId) {
          setActiveProfileId(data.activeProfileId);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const loaded = loadSettings();
    const pid = loadActiveProfileId();
    setSettings(loaded);
    setActiveProfileId(pid);
    saveActiveProfileId(pid);

    if (loaded.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    refreshStats(pid, loaded);
    refreshProfiles();

    fetch('/api/ai-status')
      .then((r) => (r.ok ? r.json() : { hasServerKey: false }))
      .then((d) => setHasServerAiKey(Boolean(d.hasServerKey)))
      .catch(() => setHasServerAiKey(false));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, [refreshStats, refreshProfiles]);

  const switchProfile = async (profileId: number) => {
    saveActiveProfileId(profileId);
    setActiveProfileId(profileId);
    await refreshStats(profileId, settings);
    await refreshProfiles();
  };

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (next.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    refreshStats(activeProfileId, next);
  };

  const toggleTheme = () => {
    const nextTheme: 'light' | 'dark' = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ ...settings, theme: nextTheme });
  };

  const hasAiKey = Boolean(settings.geminiApiKey?.trim() || hasServerAiKey);

  return (
    <AppContext.Provider
      value={{
        stats,
        profiles,
        activeProfileId,
        switchProfile,
        refreshProfiles,
        refreshStats: () => refreshStats(activeProfileId, settings),
        settings,
        updateSettings,
        openSettings: () => setSettingsOpen(true),
        toggleTheme,
        hasServerAiKey,
        hasAiKey,
      }}
    >
      {children}
      <SettingsModal
        isOpen={settingsOpen}
        hasServerKey={hasServerAiKey}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={updateSettings}
      />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
