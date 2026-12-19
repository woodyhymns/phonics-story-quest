import {
  getProgressStorageKey,
  getRazMasteredStorageKey,
  getRazCustomStorageKey,
  getRazMetaStorageKey,
  computeStreakFromDates,
  reconstructDatesFromLegacyStreak,
  sanitizeActiveDates,
  ProfileStreak,
  StoredDailyEntry,
} from './profiles';

export const PROGRESS_SNAPSHOT_SCHEMA_VERSION = 2 as const;

export type StageNumber = 0 | 1 | 2 | 3;

export interface LwwElement {
  present: boolean;
  updatedAt: number;
}

export interface LwwGearSlot {
  accessoryId: string | null;
  updatedAt: number;
}

export interface DailyGoalSnapshot {
  todayCount: number;
  todayDate: string | null;
  todayActivityIds: string[];
}

export interface ReaderProgressSnapshot {
  schemaVersion: typeof PROGRESS_SNAPSHOT_SCHEMA_VERSION;
  updatedAt: string;
  completedStages: Record<string, StageNumber[]>;
  stickers: string[];
  tappedWords: string[];
  tappedWordsMeta: Record<string, LwwElement>;
  meadowGear: Record<string, string>;
  meadowGearMeta: Record<string, LwwGearSlot>;
  activeDates: string[];
  streak: ProfileStreak;
  dailyGoal: DailyGoalSnapshot;
  razMastered: string[];
  razMasteredMeta: Record<string, LwwElement>;
  razCustomWords: string[];
  razCustomWordsMeta: Record<string, LwwElement>;
}

export type ApplySnapshotResult =
  | { ok: true }
  | { ok: false; error: unknown };

const STREAKS_KEY = 'phonics_story_quest_streaks_v1';
const DAILY_GOAL_KEY = 'phonics_story_quest_daily_goal_v1';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

function dedupeStrings(items: string[], maxLen?: number): string[] {
  const out = Array.from(new Set(items.filter((x) => typeof x === 'string' && x.length > 0)));
  return typeof maxLen === 'number' ? out.slice(0, maxLen) : out;
}

function sanitizeStages(raw: unknown): Record<string, StageNumber[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, StageNumber[]> = {};
  for (const [unitId, arr] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(arr)) continue;
    const stages = Array.from(
      new Set(arr.filter((s): s is StageNumber => s === 0 || s === 1 || s === 2 || s === 3))
    ).sort((a, b) => a - b);
    if (stages.length > 0) result[unitId] = stages;
  }
  return result;
}

function sanitizeGear(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v.length > 0) out[k] = v;
  }
  return out;
}

function sanitizeLwwElements(
  rawMeta: unknown,
  presentItems: string[],
  fallbackTs: number
): Record<string, LwwElement> {
  const out: Record<string, LwwElement> = {};
  if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
    for (const [key, val] of Object.entries(rawMeta as Record<string, unknown>)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const rec = val as Partial<LwwElement>;
        if (typeof rec.present === 'boolean') {
          const ts =
            typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
              ? rec.updatedAt
              : fallbackTs;
          out[key] = { present: rec.present, updatedAt: ts };
        }
      }
    }
  }
  for (const item of presentItems) {
    if (!(item in out)) {
      out[item] = { present: true, updatedAt: fallbackTs };
    }
  }
  return out;
}

function sanitizeGearMeta(
  rawMeta: unknown,
  gear: Record<string, string>,
  fallbackTs: number
): Record<string, LwwGearSlot> {
  const out: Record<string, LwwGearSlot> = {};
  if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
    for (const [stickerId, val] of Object.entries(rawMeta as Record<string, unknown>)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const rec = val as Partial<LwwGearSlot>;
        const accessoryId =
          typeof rec.accessoryId === 'string' && rec.accessoryId.length > 0
            ? rec.accessoryId
            : null;
        const ts =
          typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
            ? rec.updatedAt
            : fallbackTs;
        out[stickerId] = { accessoryId, updatedAt: ts };
      }
    }
  }
  for (const [stickerId, accessoryId] of Object.entries(gear)) {
    if (!(stickerId in out)) {
      out[stickerId] = { accessoryId, updatedAt: fallbackTs };
    }
  }
  return out;
}

function mergeLwwElementMaps(
  a: Record<string, LwwElement>,
  b: Record<string, LwwElement>,
  maxLen?: number
): { items: string[]; meta: Record<string, LwwElement> } {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const meta: Record<string, LwwElement> = {};
  for (const key of keys) {
    const ea = a[key];
    const eb = b[key];
    if (ea && eb) {
      if (eb.updatedAt > ea.updatedAt) {
        meta[key] = { ...eb };
      } else if (ea.updatedAt > eb.updatedAt) {
        meta[key] = { ...ea };
      } else {
        // Deterministic tie-break on identical timestamp: preserve deletion (false) vs add -> pick present: true for safety?
        // Using present: ea.present && eb.present ensures a simultaneous delete isn't resurrected.
        meta[key] = { present: ea.present && eb.present, updatedAt: ea.updatedAt };
      }
    } else if (ea) {
      meta[key] = { ...ea };
    } else if (eb) {
      meta[key] = { ...eb };
    }
  }

  const presentEntries = Object.entries(meta)
    .filter(([, v]) => v.present)
    .sort((x, y) => y[1].updatedAt - x[1].updatedAt || x[0].localeCompare(y[0]))
    .map(([k]) => k);

  return {
    items: typeof maxLen === 'number' ? presentEntries.slice(0, maxLen) : presentEntries,
    meta,
  };
}

function mergeGearMetaMaps(
  a: Record<string, LwwGearSlot>,
  b: Record<string, LwwGearSlot>
): { gear: Record<string, string>; meta: Record<string, LwwGearSlot> } {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const meta: Record<string, LwwGearSlot> = {};
  const gear: Record<string, string> = {};

  for (const stickerId of keys) {
    const ga = a[stickerId];
    const gb = b[stickerId];
    let winner: LwwGearSlot;
    if (ga && gb) {
      if (gb.updatedAt > ga.updatedAt) {
        winner = { ...gb };
      } else if (ga.updatedAt > gb.updatedAt) {
        winner = { ...ga };
      } else {
        // Deterministic tie-break on identical timestamp
        const aVal = ga.accessoryId ?? '';
        const bVal = gb.accessoryId ?? '';
        winner = aVal >= bVal ? { ...ga } : { ...gb };
      }
    } else {
      winner = { ...(ga ?? gb)! };
    }
    meta[stickerId] = winner;
    if (winner.accessoryId) {
      gear[stickerId] = winner.accessoryId;
    }
  }

  return { gear, meta };
}

/**
 * Upgrades a v1 or partial snapshot into a canonical v2 ReaderProgressSnapshot.
 */
export function normalizeSnapshot(
  raw: unknown,
  now: Date = new Date()
): ReaderProgressSnapshot {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const updatedAt =
    typeof obj.updatedAt === 'string' && Number.isFinite(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : now.toISOString();
  // Legacy items without explicit per-item timestamps get ts = 0 so any real timestamped edit wins.
  const legacyItemTs = 0;

  const rawStreak =
    obj.streak && typeof obj.streak === 'object' && !Array.isArray(obj.streak)
      ? (obj.streak as Partial<ProfileStreak>)
      : {};
  const explicitDates = sanitizeActiveDates(obj.activeDates ?? rawStreak.activeDates);
  const activeDates =
    explicitDates.length > 0
      ? explicitDates
      : reconstructDatesFromLegacyStreak(
          typeof rawStreak.streakDays === 'number' ? rawStreak.streakDays : 0,
          typeof rawStreak.lastReadDate === 'string' ? rawStreak.lastReadDate : null
        );
  const streak = computeStreakFromDates(activeDates, now);

  const rawDaily =
    obj.dailyGoal && typeof obj.dailyGoal === 'object' && !Array.isArray(obj.dailyGoal)
      ? (obj.dailyGoal as Partial<DailyGoalSnapshot>)
      : {};
  const todayDate =
    typeof rawDaily.todayDate === 'string' && DATE_RE.test(rawDaily.todayDate)
      ? rawDaily.todayDate
      : null;
  const todayActivityIds = Array.isArray(rawDaily.todayActivityIds)
    ? dedupeStrings(rawDaily.todayActivityIds as string[])
    : [];
  const rawTodayCount =
    typeof rawDaily.todayCount === 'number' && Number.isFinite(rawDaily.todayCount) && rawDaily.todayCount > 0
      ? Math.floor(rawDaily.todayCount)
      : 0;
  const dailyGoal: DailyGoalSnapshot = {
    todayDate,
    todayActivityIds,
    todayCount: todayDate ? Math.max(rawTodayCount, todayActivityIds.length) : 0,
  };

  const tappedWords = Array.isArray(obj.tappedWords)
    ? dedupeStrings(obj.tappedWords as string[], 24)
    : [];
  const tappedWordsMeta = sanitizeLwwElements(obj.tappedWordsMeta, tappedWords, legacyItemTs);

  const meadowGear = sanitizeGear(obj.meadowGear);
  const meadowGearMeta = sanitizeGearMeta(obj.meadowGearMeta, meadowGear, legacyItemTs);

  const razMastered = Array.isArray(obj.razMastered)
    ? dedupeStrings(obj.razMastered as string[])
    : [];
  const razMasteredMeta = sanitizeLwwElements(obj.razMasteredMeta, razMastered, legacyItemTs);

  const razCustomWords = Array.isArray(obj.razCustomWords)
    ? dedupeStrings(obj.razCustomWords as string[], 16)
    : [];
  const razCustomWordsMeta = sanitizeLwwElements(obj.razCustomWordsMeta, razCustomWords, legacyItemTs);

  return {
    schemaVersion: PROGRESS_SNAPSHOT_SCHEMA_VERSION,
    updatedAt,
    completedStages: sanitizeStages(obj.completedStages),
    stickers: Array.isArray(obj.stickers) ? dedupeStrings(obj.stickers as string[]) : [],
    tappedWords,
    tappedWordsMeta,
    meadowGear,
    meadowGearMeta,
    activeDates,
    streak,
    dailyGoal,
    razMastered,
    razMasteredMeta,
    razCustomWords,
    razCustomWordsMeta,
  };
}

/**
 * Exports all local learning state for a single reader profile into one
 * portable, schema-v2 snapshot (ready for local backup or future cloud sync).
 */
export function exportProfileSnapshot(
  profileId: string,
  now: Date = new Date()
): ReaderProgressSnapshot {
  const progress = safeReadJson<Record<string, unknown>>(getProgressStorageKey(profileId), {});
  const streaksMap = safeReadJson<Record<string, Partial<ProfileStreak>>>(STREAKS_KEY, {});
  const dailyMap = safeReadJson<Record<string, Partial<StoredDailyEntry>>>(DAILY_GOAL_KEY, {});
  const razMastered = safeReadJson<unknown>(getRazMasteredStorageKey(profileId), []);
  const razCustomWords = safeReadJson<unknown>(getRazCustomStorageKey(profileId), []);
  const razMeta = safeReadJson<Record<string, unknown>>(getRazMetaStorageKey(profileId), {});

  const rawStreak = streaksMap[profileId];
  const rawDaily = dailyMap[profileId];

  return normalizeSnapshot(
    {
      schemaVersion: PROGRESS_SNAPSHOT_SCHEMA_VERSION,
      updatedAt: now.toISOString(),
      completedStages: progress.completedStages,
      stickers: progress.stickers,
      tappedWords: progress.tappedWords,
      tappedWordsMeta: progress.tappedWordsMeta,
      meadowGear: progress.meadowGear,
      meadowGearMeta: progress.meadowGearMeta,
      activeDates: rawStreak?.activeDates,
      streak: rawStreak,
      dailyGoal: rawDaily,
      razMastered,
      razMasteredMeta: razMeta.mastered,
      razCustomWords,
      razCustomWordsMeta: razMeta.custom,
    },
    now
  );
}

/**
 * Commutative, associative, idempotent merge of two ReaderProgressSnapshots (v1 or v2).
 * - completedStages & stickers: monotonic set union
 * - activeDates -> streak: set union of reading dates (never shortens a streak!)
 * - dailyGoal: set union of todayActivityIds on latest date (never undercounts different activities!)
 * - meadowGear: per-slot LWW-Register (independent of snapshot export time; preserves unequip!)
 * - tappedWords / razMastered / razCustomWords: per-item LWW-Element-Set (preserves deletions!)
 */
export function mergeProfileSnapshots(
  localRaw: ReaderProgressSnapshot | Record<string, unknown>,
  remoteRaw: ReaderProgressSnapshot | Record<string, unknown>,
  now: Date = new Date()
): ReaderProgressSnapshot {
  const local = normalizeSnapshot(localRaw, now);
  const remote = normalizeSnapshot(remoteRaw, now);

  const localTs = Date.parse(local.updatedAt) || 0;
  const remoteTs = Date.parse(remote.updatedAt) || 0;
  const newerUpdatedAt = remoteTs >= localTs ? remote.updatedAt : local.updatedAt;

  // 1. Monotonic achievements: completedStages & stickers
  const unitIds = new Set([
    ...Object.keys(local.completedStages),
    ...Object.keys(remote.completedStages),
  ]);
  const completedStages: Record<string, StageNumber[]> = {};
  for (const unitId of unitIds) {
    const merged = Array.from(
      new Set([...(local.completedStages[unitId] ?? []), ...(remote.completedStages[unitId] ?? [])])
    ).sort((a, b) => a - b);
    if (merged.length > 0) completedStages[unitId] = merged;
  }
  const stickers = dedupeStrings([...local.stickers, ...remote.stickers]).sort();

  // 2. Streak: union of active reading dates -> derive streak without ever shortening
  const activeDates = sanitizeActiveDates([...local.activeDates, ...remote.activeDates]);
  const streak = computeStreakFromDates(activeDates, now);

  // 3. Daily goal: union of distinct activity IDs on the latest date
  let dailyGoal: DailyGoalSnapshot;
  const ldDate = local.dailyGoal.todayDate ?? '';
  const rdDate = remote.dailyGoal.todayDate ?? '';
  if (!ldDate && !rdDate) {
    dailyGoal = { todayDate: null, todayActivityIds: [], todayCount: 0 };
  } else if (ldDate === rdDate) {
    const mergedIds = dedupeStrings([
      ...local.dailyGoal.todayActivityIds,
      ...remote.dailyGoal.todayActivityIds,
    ]).sort();
    // Preserve legacy count if either side had count-only entries without activity IDs
    const localLegacyOnly = Math.max(0, local.dailyGoal.todayCount - local.dailyGoal.todayActivityIds.length);
    const remoteLegacyOnly = Math.max(0, remote.dailyGoal.todayCount - remote.dailyGoal.todayActivityIds.length);
    const legacyFloor = Math.max(localLegacyOnly, remoteLegacyOnly);
    dailyGoal = {
      todayDate: local.dailyGoal.todayDate,
      todayActivityIds: mergedIds,
      todayCount: Math.max(mergedIds.length + legacyFloor, local.dailyGoal.todayCount, remote.dailyGoal.todayCount),
    };
  } else if (rdDate > ldDate) {
    dailyGoal = {
      todayDate: remote.dailyGoal.todayDate,
      todayActivityIds: [...remote.dailyGoal.todayActivityIds].sort(),
      todayCount: Math.max(remote.dailyGoal.todayCount, remote.dailyGoal.todayActivityIds.length),
    };
  } else {
    dailyGoal = {
      todayDate: local.dailyGoal.todayDate,
      todayActivityIds: [...local.dailyGoal.todayActivityIds].sort(),
      todayCount: Math.max(local.dailyGoal.todayCount, local.dailyGoal.todayActivityIds.length),
    };
  }

  // 4. Mutable word sets: per-item LWW-Element-Set (preserves deletions!)
  const mergedTapped = mergeLwwElementMaps(local.tappedWordsMeta, remote.tappedWordsMeta, 24);
  const mergedRazMastered = mergeLwwElementMaps(local.razMasteredMeta, remote.razMasteredMeta);
  const mergedRazCustom = mergeLwwElementMaps(local.razCustomWordsMeta, remote.razCustomWordsMeta, 16);

  // 5. Meadow accessories: per-slot LWW-Register (independent of snapshot export time!)
  const mergedGear = mergeGearMetaMaps(local.meadowGearMeta, remote.meadowGearMeta);

  return {
    schemaVersion: PROGRESS_SNAPSHOT_SCHEMA_VERSION,
    updatedAt: newerUpdatedAt,
    completedStages,
    stickers,
    tappedWords: mergedTapped.items,
    tappedWordsMeta: mergedTapped.meta,
    meadowGear: mergedGear.gear,
    meadowGearMeta: mergedGear.meta,
    activeDates,
    streak,
    dailyGoal,
    razMastered: mergedRazMastered.items,
    razMasteredMeta: mergedRazMastered.meta,
    razCustomWords: mergedRazCustom.items,
    razCustomWordsMeta: mergedRazCustom.meta,
  };
}

/**
 * Atomically applies a ReaderProgressSnapshot back into per-profile localStorage keys.
 * If ANY write throws (e.g., QuotaExceededError), all previously modified keys are
 * rolled back to their exact prior raw values and `{ ok: false, error }` is returned.
 */
export function applyProfileSnapshot(
  profileId: string,
  rawSnapshot: ReaderProgressSnapshot | Record<string, unknown>,
  now: Date = new Date()
): ApplySnapshotResult {
  const snapshot = normalizeSnapshot(rawSnapshot, now);

  const progressKey = getProgressStorageKey(profileId);
  const razMasteredKey = getRazMasteredStorageKey(profileId);
  const razCustomKey = getRazCustomStorageKey(profileId);
  const razMetaKey = getRazMetaStorageKey(profileId);

  const streaksMap = safeReadJson<Record<string, ProfileStreak>>(STREAKS_KEY, {});
  streaksMap[profileId] = {
    streakDays: snapshot.streak.streakDays,
    lastReadDate: snapshot.streak.lastReadDate,
    activeDates: snapshot.activeDates,
  };

  const dailyMap = safeReadJson<Record<string, StoredDailyEntry>>(DAILY_GOAL_KEY, {});
  dailyMap[profileId] = {
    todayCount: snapshot.dailyGoal.todayCount,
    todayDate: snapshot.dailyGoal.todayDate,
    todayActivityIds: snapshot.dailyGoal.todayActivityIds,
  };

  const writes: Array<[string, string]> = [
    [
      progressKey,
      JSON.stringify({
        completedStages: snapshot.completedStages,
        stickers: snapshot.stickers,
        tappedWords: snapshot.tappedWords,
        tappedWordsMeta: snapshot.tappedWordsMeta,
        meadowGear: snapshot.meadowGear,
        meadowGearMeta: snapshot.meadowGearMeta,
      }),
    ],
    [STREAKS_KEY, JSON.stringify(streaksMap)],
    [DAILY_GOAL_KEY, JSON.stringify(dailyMap)],
    [razMasteredKey, JSON.stringify(snapshot.razMastered)],
    [razCustomKey, JSON.stringify(snapshot.razCustomWords)],
    [
      razMetaKey,
      JSON.stringify({
        mastered: snapshot.razMasteredMeta,
        custom: snapshot.razCustomWordsMeta,
      }),
    ],
  ];

  // Snapshot prior raw values for exact rollback
  const backups: Array<[string, string | null]> = writes.map(([key]) => {
    try {
      return [key, localStorage.getItem(key)];
    } catch {
      return [key, null];
    }
  });

  const writtenCount = { n: 0 };
  try {
    for (const [key, val] of writes) {
      localStorage.setItem(key, val);
      writtenCount.n += 1;
    }
    return { ok: true };
  } catch (error) {
    // Roll back every key that was modified before the failure
    for (let i = writtenCount.n - 1; i >= 0; i--) {
      const [key, prevVal] = backups[i];
      try {
        if (prevVal === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, prevVal);
        }
      } catch {
        // Best-effort rollback if storage itself is completely unavailable
      }
    }
    return { ok: false, error };
  }
}
