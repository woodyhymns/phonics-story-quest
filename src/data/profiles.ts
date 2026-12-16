export interface ReaderProfile {
  id: string;
  name: string;
  avatar: string; // matches Illustration key: 'cat' | 'frog' | 'bee' | etc.
}

export const AVATAR_CHOICES = [
  { key: 'cat', label: 'Sunny Cat' },
  { key: 'frog', label: 'Pond Frog' },
  { key: 'bee', label: 'Busy Bee' },
  { key: 'pig', label: 'Happy Pig' },
  { key: 'dog', label: 'Sunny Dog' },
  { key: 'fish', label: 'Ocean Fish' },
  { key: 'rain', label: 'Trail Snail' },
  { key: 'toad', label: 'River Toad' },
];

const PROFILES_KEY = 'phonics_story_quest_profiles_v1';
const LEGACY_PROGRESS_KEY = 'phonics_adventure_progress_v1';
const STREAKS_KEY = 'phonics_story_quest_streaks_v1';
const DAILY_GOAL_KEY = 'phonics_story_quest_daily_goal_v1';
export const DAILY_READING_GOAL = 3;

export interface ProfileStreak {
  streakDays: number;
  lastReadDate: string | null;
}

export interface DailyGoalProgress {
  todayCount: number;
  goal: number;
}

interface StoredDailyEntry {
  todayCount: number;
  todayDate: string | null;
}

export interface ProfilesStore {
  activeId: string;
  profiles: ReaderProfile[];
}

const DEFAULT_PROFILE: ReaderProfile = {
  id: 'default',
  name: 'Reader',
  avatar: 'cat',
};

export function loadProfilesStore(): ProfilesStore {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(parsed.profiles) &&
        parsed.profiles.length > 0
      ) {
        const valid = parsed.profiles.filter(
          (p: unknown): p is ReaderProfile =>
            Boolean(p) &&
            typeof p === 'object' &&
            typeof (p as ReaderProfile).id === 'string' &&
            typeof (p as ReaderProfile).name === 'string' &&
            typeof (p as ReaderProfile).avatar === 'string'
        );
        if (valid.length > 0) {
          const activeId = valid.some((p: ReaderProfile) => p.id === parsed.activeId)
            ? parsed.activeId
            : valid[0].id;
          return { activeId, profiles: valid };
        }
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return { activeId: DEFAULT_PROFILE.id, profiles: [DEFAULT_PROFILE] };
}

export function saveProfilesStore(store: ProfilesStore) {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function getProgressStorageKey(profileId: string): string {
  // Default profile seamlessly reuses legacy key so existing progress is 100% preserved!
  return profileId === 'default'
    ? LEGACY_PROGRESS_KEY
    : `phonics_adventure_progress_${profileId}`;
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayLocalDate(date: Date): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return formatLocalDate(prev);
}

function loadStreaksMap(): Record<string, ProfileStreak> {
  try {
    const raw = localStorage.getItem(STREAKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, ProfileStreak> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Partial<ProfileStreak>;
        const days = typeof rec.streakDays === 'number' && Number.isFinite(rec.streakDays) && rec.streakDays > 0
          ? Math.floor(rec.streakDays)
          : 0;
        const lastReadDate =
          typeof rec.lastReadDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.lastReadDate)
            ? rec.lastReadDate
            : null;
        clean[id] = { streakDays: days, lastReadDate };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveStreaksMap(map: Record<string, ProfileStreak>) {
  try {
    localStorage.setItem(STREAKS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function getProfileStreak(profileId: string, now: Date = new Date()): ProfileStreak {
  const map = loadStreaksMap();
  const entry = map[profileId];
  if (!entry || !entry.lastReadDate || entry.streakDays <= 0) {
    return { streakDays: 0, lastReadDate: entry?.lastReadDate ?? null };
  }
  const today = formatLocalDate(now);
  const yesterday = getYesterdayLocalDate(now);
  if (entry.lastReadDate === today || entry.lastReadDate === yesterday) {
    return entry;
  }
  return { streakDays: 0, lastReadDate: entry.lastReadDate };
}

function loadDailyGoalMap(): Record<string, StoredDailyEntry> {
  try {
    const raw = localStorage.getItem(DAILY_GOAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, StoredDailyEntry> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Partial<StoredDailyEntry>;
        const count =
          typeof rec.todayCount === 'number' && Number.isFinite(rec.todayCount) && rec.todayCount > 0
            ? Math.floor(rec.todayCount)
            : 0;
        const todayDate =
          typeof rec.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.todayDate)
            ? rec.todayDate
            : null;
        clean[id] = { todayCount: count, todayDate };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveDailyGoalMap(map: Record<string, StoredDailyEntry>) {
  try {
    localStorage.setItem(DAILY_GOAL_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function getDailyGoalProgress(profileId: string, now: Date = new Date()): DailyGoalProgress {
  const map = loadDailyGoalMap();
  const entry = map[profileId];
  const today = formatLocalDate(now);
  if (!entry || entry.todayDate !== today) {
    return { todayCount: 0, goal: DAILY_READING_GOAL };
  }
  return { todayCount: entry.todayCount, goal: DAILY_READING_GOAL };
}

export function recordReadingActivity(profileId: string, now: Date = new Date()): ProfileStreak {
  const map = loadStreaksMap();
  const prev = map[profileId];
  const today = formatLocalDate(now);
  const yesterday = getYesterdayLocalDate(now);

  let next: ProfileStreak;
  if (prev?.lastReadDate === today) {
    next = { streakDays: Math.max(1, prev.streakDays), lastReadDate: today };
  } else if (prev?.lastReadDate === yesterday) {
    next = { streakDays: Math.max(1, prev.streakDays) + 1, lastReadDate: today };
  } else {
    next = { streakDays: 1, lastReadDate: today };
  }

  map[profileId] = next;
  saveStreaksMap(map);

  // Also increment today's daily reading goal progress
  const dailyMap = loadDailyGoalMap();
  const prevDaily = dailyMap[profileId];
  const nextCount = prevDaily?.todayDate === today ? prevDaily.todayCount + 1 : 1;
  dailyMap[profileId] = { todayCount: nextCount, todayDate: today };
  saveDailyGoalMap(dailyMap);

  return next;
}

export function getProfileSummaryStats(profileId: string): {
  stars: number;
  stickers: number;
  streakDays: number;
} {
  const { streakDays } = getProfileStreak(profileId);
  try {
    const raw = localStorage.getItem(getProgressStorageKey(profileId));
    if (!raw) return { stars: 0, stickers: 0, streakDays };
    const parsed = JSON.parse(raw);
    const completed = parsed?.completedStages && typeof parsed.completedStages === 'object'
      ? parsed.completedStages
      : {};
    const stars = Object.values(completed).reduce<number>(
      (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );
    const stickers = Array.isArray(parsed?.stickers) ? parsed.stickers.length : 0;
    return { stars, stickers, streakDays };
  } catch {
    return { stars: 0, stickers: 0, streakDays };
  }
}
