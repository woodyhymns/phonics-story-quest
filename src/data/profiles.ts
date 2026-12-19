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
  activeDates?: string[];
}

export interface DailyGoalProgress {
  todayCount: number;
  goal: number;
}

export interface StoredDailyEntry {
  todayCount: number;
  todayDate: string | null;
  todayActivityIds?: string[];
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

export function getRazMasteredStorageKey(profileId: string): string {
  return profileId === 'default'
    ? 'phonics_raz_mastered_v1'
    : `phonics_raz_mastered_${profileId}`;
}

export function getRazCustomStorageKey(profileId: string): string {
  return profileId === 'default'
    ? 'phonics_raz_custom_words_v1'
    : `phonics_raz_custom_words_${profileId}`;
}

export function getRazMetaStorageKey(profileId: string): string {
  return profileId === 'default'
    ? 'phonics_raz_meta_v1'
    : `phonics_raz_meta_${profileId}`;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ACTIVE_DATES = 400;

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

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return formatLocalDate(dt);
}

export function reconstructDatesFromLegacyStreak(
  streakDays: number,
  lastReadDate: string | null
): string[] {
  if (!lastReadDate || !DATE_RE.test(lastReadDate) || streakDays <= 0) return [];
  const count = Math.min(Math.floor(streakDays), MAX_ACTIVE_DATES);
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(shiftDateStr(lastReadDate, -i));
  }
  return dates;
}

export function sanitizeActiveDates(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = Array.from(
    new Set(raw.filter((d): d is string => typeof d === 'string' && DATE_RE.test(d)))
  ).sort();
  return unique.slice(-MAX_ACTIVE_DATES);
}

export function computeStreakFromDates(
  activeDates: string[],
  now: Date = new Date()
): ProfileStreak {
  const sorted = sanitizeActiveDates(activeDates);
  if (sorted.length === 0) {
    return { streakDays: 0, lastReadDate: null, activeDates: [] };
  }
  const dateSet = new Set(sorted);
  const lastReadDate = sorted[sorted.length - 1];
  const today = formatLocalDate(now);
  const yesterday = getYesterdayLocalDate(now);

  let anchor: string | null = null;
  if (dateSet.has(today)) {
    anchor = today;
  } else if (dateSet.has(yesterday)) {
    anchor = yesterday;
  }

  if (!anchor) {
    return { streakDays: 0, lastReadDate, activeDates: sorted };
  }

  let streakDays = 0;
  let cursor = anchor;
  while (dateSet.has(cursor)) {
    streakDays += 1;
    cursor = shiftDateStr(cursor, -1);
  }
  return { streakDays, lastReadDate, activeDates: sorted };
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
          typeof rec.lastReadDate === 'string' && DATE_RE.test(rec.lastReadDate)
            ? rec.lastReadDate
            : null;
        const storedDates = sanitizeActiveDates(rec.activeDates);
        const activeDates =
          storedDates.length > 0
            ? storedDates
            : reconstructDatesFromLegacyStreak(days, lastReadDate);
        clean[id] = { streakDays: days, lastReadDate, activeDates };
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
  if (!entry) {
    return { streakDays: 0, lastReadDate: null, activeDates: [] };
  }
  const activeDates =
    entry.activeDates && entry.activeDates.length > 0
      ? entry.activeDates
      : reconstructDatesFromLegacyStreak(entry.streakDays, entry.lastReadDate);
  return computeStreakFromDates(activeDates, now);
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
          typeof rec.todayDate === 'string' && DATE_RE.test(rec.todayDate)
            ? rec.todayDate
            : null;
        const todayActivityIds = Array.isArray(rec.todayActivityIds)
          ? Array.from(new Set(rec.todayActivityIds.filter((x): x is string => typeof x === 'string' && x.length > 0)))
          : [];
        clean[id] = {
          todayCount: Math.max(count, todayActivityIds.length),
          todayDate,
          todayActivityIds,
        };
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
  return {
    todayCount: Math.max(entry.todayCount, entry.todayActivityIds?.length ?? 0),
    goal: DAILY_READING_GOAL,
  };
}

export function recordReadingActivity(
  profileId: string,
  nowOrActivityId: Date | string = new Date(),
  maybeNow?: Date
): ProfileStreak {
  const activityId = typeof nowOrActivityId === 'string' ? nowOrActivityId : undefined;
  const now = nowOrActivityId instanceof Date ? nowOrActivityId : (maybeNow ?? new Date());

  const map = loadStreaksMap();
  const prev = map[profileId];
  const today = formatLocalDate(now);
  const prevDates =
    prev?.activeDates && prev.activeDates.length > 0
      ? prev.activeDates
      : reconstructDatesFromLegacyStreak(prev?.streakDays ?? 0, prev?.lastReadDate ?? null);
  const mergedDates = sanitizeActiveDates([...prevDates, today]);
  const next = computeStreakFromDates(mergedDates, now);

  map[profileId] = next;
  saveStreaksMap(map);

  // Update today's daily reading goal progress (deduplicated per activityId on the same day!)
  const dailyMap = loadDailyGoalMap();
  const prevDaily = dailyMap[profileId];
  const isSameDay = prevDaily?.todayDate === today;
  const prevIds = isSameDay ? (prevDaily.todayActivityIds ?? []) : [];
  const prevCount = isSameDay ? prevDaily.todayCount : 0;

  let nextIds = prevIds;
  let nextCount = prevCount;
  if (activityId) {
    if (!prevIds.includes(activityId)) {
      nextIds = [...prevIds, activityId];
      nextCount = Math.max(prevCount + 1, nextIds.length);
    }
  } else {
    nextCount = prevCount + 1;
  }

  dailyMap[profileId] = {
    todayCount: nextCount,
    todayDate: today,
    todayActivityIds: nextIds,
  };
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
