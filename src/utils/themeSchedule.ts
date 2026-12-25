export type ThemeMode =
  | 'minimal'
  | 'minimal-dark'
  | 'suncoast'
  | 'suncoast-dark'
  | 'light'
  | 'dark';

export type BeijingSlotId = 'am' | 'nap' | 'pm' | 'night';

export const THEME_STORAGE_KEY = 'phys-exam-studio-theme-v3';
export const DAILY_THEME_STORAGE_KEY = 'phys-exam-studio-daily-theme-v1';

export const THEME_CYCLE: ThemeMode[] = [
  'minimal',
  'minimal-dark',
  'suncoast',
  'suncoast-dark',
  'light',
  'dark',
];

export const MINIMAL_THEMES: ThemeMode[] = ['minimal', 'minimal-dark'];
export const CLASSIC_THEMES: ThemeMode[] = ['suncoast', 'suncoast-dark', 'light', 'dark'];

export function isMinimalTheme(theme: ThemeMode): boolean {
  return theme === 'minimal' || theme === 'minimal-dark';
}

export const THEME_META: Record<
  ThemeMode,
  {
    short: string;
    label: string;
    desc: string;
    layout: 'minimal' | 'classic';
    themeColor: string;
  }
> = {
  minimal: {
    short: '极简白',
    label: '极简专注 · 浅色',
    desc: '只保留公式应用场景与刷题详解',
    layout: 'minimal',
    themeColor: '#F7F6F2',
  },
  'minimal-dark': {
    short: '极简夜',
    label: '极简专注 · 深色',
    desc: '深色护眼两段式极简刷题视图',
    layout: 'minimal',
    themeColor: '#121316',
  },
  suncoast: {
    short: '海岸',
    label: '阳光海岸 · 完整工作台',
    desc: '圆角暖沙白天与全部 6 大板块',
    layout: 'classic',
    themeColor: '#FFF6E6',
  },
  'suncoast-dark': {
    short: '海岸夜',
    label: '海岸黑夜 · 完整工作台',
    desc: '圆角海夜深色与全部 6 大板块',
    layout: 'classic',
    themeColor: '#141629',
  },
  light: {
    short: '纸墨白',
    label: '米纸白天 · 完整工作台',
    desc: '直角暖纸浅色与全部 6 大板块',
    layout: 'classic',
    themeColor: '#ECE4D2',
  },
  dark: {
    short: '炭墨夜',
    label: '暗炭黑夜 · 完整工作台',
    desc: '直角深色炭墨与全部 6 大板块',
    layout: 'classic',
    themeColor: '#141311',
  },
};

export interface BeijingClockInfo {
  dateKey: string;
  hour: number;
  minute: number;
  totalMinutes: number;
  timeLabel: string;
  slotId: BeijingSlotId;
  slotLabel: string;
  slotKey: string;
}

export interface ScheduledThemeInfo extends BeijingClockInfo {
  theme: ThemeMode;
  amTheme: 'suncoast' | 'light';
  pmTheme: 'suncoast' | 'light';
}

export interface EffectiveThemeResult {
  theme: ThemeMode;
  isManual: boolean;
  scheduled: ScheduledThemeInfo;
}

interface StoredManualOverride {
  mode: 'manual';
  theme: ThemeMode;
  slotKey: string;
  persist?: boolean;
}

interface StoredDailyPair {
  dateKey: string;
  amTheme: 'suncoast' | 'light';
}

const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return (
    value === 'minimal' ||
    value === 'minimal-dark' ||
    value === 'suncoast' ||
    value === 'suncoast-dark' ||
    value === 'light' ||
    value === 'dark'
  );
}

/**
 * Computes exact Beijing Time (UTC+8, China Standard Time, no DST).
 * New default UI schedule:
 * - Daytime (06:00–18:00): 'minimal' (极简白)
 * - Nighttime (18:00–06:00): 'minimal-dark' (极简夜)
 * Users can switch freely to any of the 6 appearances via the Appearance switcher.
 */
export function getBeijingClock(now = Date.now()): BeijingClockInfo {
  const bj = new Date(now + BEIJING_OFFSET_MS);
  const year = bj.getUTCFullYear();
  const month = bj.getUTCMonth() + 1;
  const day = bj.getUTCDate();
  const hour = bj.getUTCHours();
  const minute = bj.getUTCMinutes();
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const totalMinutes = hour * 60 + minute;

  let slotId: BeijingSlotId;
  let slotLabel: string;
  if (totalMinutes >= 360 && totalMinutes < 750) {
    slotId = 'am';
    slotLabel = '上午 06:00–12:30';
  } else if (totalMinutes >= 750 && totalMinutes < 825) {
    slotId = 'nap';
    slotLabel = '午休 12:30–13:45';
  } else if (totalMinutes >= 825 && totalMinutes < 1080) {
    slotId = 'pm';
    slotLabel = '下午 13:45–18:00';
  } else {
    slotId = 'night';
    slotLabel = '夜晚 18:00–06:00';
  }

  let slotDateKey = dateKey;
  if (slotId === 'night' && totalMinutes < 360) {
    const prev = new Date(now + BEIJING_OFFSET_MS - 24 * 60 * 60 * 1000);
    slotDateKey = `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, '0')}-${String(prev.getUTCDate()).padStart(2, '0')}`;
  }

  return {
    dateKey,
    hour,
    minute,
    totalMinutes,
    timeLabel,
    slotId,
    slotLabel,
    slotKey: `${slotDateKey}:${slotId}`,
  };
}

export function getOrCreateDailyAmTheme(dateKey: string): 'suncoast' | 'light' {
  try {
    const raw = window.localStorage.getItem(DAILY_THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDailyPair>;
      if (
        parsed.dateKey === dateKey &&
        (parsed.amTheme === 'suncoast' || parsed.amTheme === 'light')
      ) {
        return parsed.amTheme;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const picked: 'suncoast' | 'light' = Math.random() < 0.5 ? 'suncoast' : 'light';
  try {
    const payload: StoredDailyPair = { dateKey, amTheme: picked };
    window.localStorage.setItem(DAILY_THEME_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
  return picked;
}

export function resolveScheduledTheme(now = Date.now()): ScheduledThemeInfo {
  const clock = getBeijingClock(now);
  const amTheme = getOrCreateDailyAmTheme(clock.dateKey);
  const pmTheme: 'suncoast' | 'light' = amTheme === 'suncoast' ? 'light' : 'suncoast';

  const theme: ThemeMode = clock.slotId === 'night' ? 'minimal-dark' : 'minimal';

  return {
    ...clock,
    theme,
    amTheme,
    pmTheme,
  };
}

function readManualOverride(expectedSlotKey: string): ThemeMode | null {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw || !raw.startsWith('{')) return null;
    const parsed = JSON.parse(raw) as Partial<StoredManualOverride>;
    if (
      parsed.mode === 'manual' &&
      isValidThemeMode(parsed.theme) &&
      (parsed.persist || parsed.slotKey === expectedSlotKey)
    ) {
      return parsed.theme;
    }
  } catch {
    // Ignore malformed legacy values
  }
  return null;
}

export function loadEffectiveTheme(now = Date.now()): EffectiveThemeResult {
  const scheduled = resolveScheduledTheme(now);
  // Allow explicit URL override ?ui=classic or ?ui=minimal
  try {
    const params = new URLSearchParams(window.location.search);
    const uiParam = params.get('ui');
    if (uiParam === 'classic') {
      const classicDefault: ThemeMode = scheduled.slotId === 'night' ? 'dark' : scheduled.amTheme;
      return { theme: classicDefault, isManual: true, scheduled };
    }
    if (uiParam === 'minimal') {
      return { theme: scheduled.theme, isManual: false, scheduled };
    }
  } catch {
    // Ignore URL parse error
  }

  const manual = readManualOverride(scheduled.slotKey);
  if (manual) {
    return { theme: manual, isManual: manual !== scheduled.theme, scheduled };
  }
  return { theme: scheduled.theme, isManual: false, scheduled };
}

export function setThemeManually(
  nextTheme: ThemeMode,
  now = Date.now(),
): EffectiveThemeResult {
  const scheduled = resolveScheduledTheme(now);
  const payload: StoredManualOverride = {
    mode: 'manual',
    theme: nextTheme,
    slotKey: scheduled.slotKey,
    persist: true,
  };
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
  return { theme: nextTheme, isManual: nextTheme !== scheduled.theme, scheduled };
}

export function resetThemeToAuto(now = Date.now()): EffectiveThemeResult {
  const scheduled = resolveScheduledTheme(now);
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Ignore storage write errors
  }
  return { theme: scheduled.theme, isManual: false, scheduled };
}

export function cycleThemeManually(
  currentTheme: ThemeMode,
  now = Date.now(),
): EffectiveThemeResult {
  const idx = THEME_CYCLE.indexOf(currentTheme);
  const next: ThemeMode = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
  return setThemeManually(next, now);
}
