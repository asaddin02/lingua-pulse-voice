import { AppSettings } from './types';

const STORAGE_KEY = 'lingua_pulse_settings_v2';
const PROFILE_STORAGE_KEY = 'lingua_pulse_active_profile_id';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  ttsVoice: '',
  speechRate: 0.95,
  dailyXpGoal: 50,
  tutorAccent: 'US English',
  theme: 'light',
  openLearning: true,
  unlimitedHearts: false,
  soundEffects: true,
  showIndonesianGloss: true,
  sttEngine: 'web_speech',
  ttsEngine: 'studio',
  localSpeechUrl: '',
  timezone:
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      : 'UTC',
};

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('lingua_pulse_settings_v1');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveProfileId(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  } catch {
    return 1;
  }
}

export function saveActiveProfileId(profileId: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, String(profileId));
    document.cookie = `lp_profile_id=${profileId}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore
  }
}

export function buildApiHeaders(settings?: AppSettings, profileId?: number): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const pid = profileId ?? loadActiveProfileId();
  headers['x-profile-id'] = String(pid);
  if (settings?.timezone) {
    headers['x-timezone'] = settings.timezone;
  }
  if (settings?.geminiApiKey?.trim()) {
    headers['x-gemini-api-key'] = settings.geminiApiKey.trim();
  }
  return headers;
}

export const getApiHeaders = buildApiHeaders;
