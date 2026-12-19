import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  exportProfileSnapshot,
  mergeProfileSnapshots,
  applyProfileSnapshot,
  normalizeSnapshot,
  PROGRESS_SNAPSHOT_SCHEMA_VERSION,
} from '../data/progressSync';
import {
  getProgressStorageKey,
  getRazMasteredStorageKey,
  getRazCustomStorageKey,
  getRazMetaStorageKey,
  getDailyGoalProgress,
  recordReadingActivity,
} from '../data/profiles';

describe('progressSync — v2 CRDT merge, atomic rollback & learning semantics', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('scopes RAZ storage keys per profile while preserving legacy keys for default', () => {
    expect(getRazMasteredStorageKey('default')).toBe('phonics_raz_mastered_v1');
    expect(getRazCustomStorageKey('default')).toBe('phonics_raz_custom_words_v1');
    expect(getRazMetaStorageKey('default')).toBe('phonics_raz_meta_v1');
    expect(getRazMasteredStorageKey('p-child-2')).toBe('phonics_raz_mastered_p-child-2');
    expect(getRazCustomStorageKey('p-child-2')).toBe('phonics_raz_custom_words_p-child-2');
    expect(getRazMetaStorageKey('p-child-2')).toBe('phonics_raz_meta_p-child-2');
  });

  it('deduplicates repeated same-stage completions on the same day (e.g. onUnlockSticker + onComplete)', () => {
    const now = new Date(2026, 11, 16, 10, 0, 0);
    recordReadingActivity('p-grace', 'unit-1:stage-3', now);
    recordReadingActivity('p-grace', 'unit-1:stage-3', now);
    expect(getDailyGoalProgress('p-grace', now).todayCount).toBe(1);

    // Distinct stage on the same day DOES increment
    recordReadingActivity('p-grace', 'unit-2:stage-0', now);
    expect(getDailyGoalProgress('p-grace', now).todayCount).toBe(2);
  });

  it('merges dailyGoal across two devices without undercounting different stages or double-counting same stage', () => {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    const devA = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T08:00:00.000Z',
        dailyGoal: { todayDate: '2026-12-16', todayCount: 1, todayActivityIds: ['unit-1:stage-0'] },
      },
      now
    );
    const devB = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T09:00:00.000Z',
        dailyGoal: { todayDate: '2026-12-16', todayCount: 1, todayActivityIds: ['unit-2:stage-0'] },
      },
      now
    );

    const merged = mergeProfileSnapshots(devA, devB, now);
    expect(merged.dailyGoal.todayActivityIds).toEqual(['unit-1:stage-0', 'unit-2:stage-0']);
    expect(merged.dailyGoal.todayCount).toBe(2);

    // Re-merging is idempotent (still 2, never 4)
    expect(mergeProfileSnapshots(merged, devA, now).dailyGoal.todayCount).toBe(2);
    expect(mergeProfileSnapshots(merged, devB, now).dailyGoal.todayCount).toBe(2);
  });

  it('never shortens reading streak when merging an older multi-day streak with a newer 1-day device', () => {
    const now = new Date(2026, 11, 16, 15, 0, 0);
    // Device A read Dec 13, 14, 15 (3-day streak)
    const devA = normalizeSnapshot(
      {
        updatedAt: '2026-12-15T18:00:00.000Z',
        activeDates: ['2026-12-13', '2026-12-14', '2026-12-15'],
      },
      now
    );
    // Device B (offline/fresh) read only Dec 16 (1-day streak)
    const devB = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T09:00:00.000Z',
        activeDates: ['2026-12-16'],
      },
      now
    );

    const merged = mergeProfileSnapshots(devA, devB, now);
    expect(merged.activeDates).toEqual(['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16']);
    expect(merged.streak.streakDays).toBe(4);
    expect(merged.streak.lastReadDate).toBe('2026-12-16');

    // Commutative: merge(B, A) === merge(A, B)
    expect(mergeProfileSnapshots(devB, devA, now).streak).toEqual(merged.streak);
  });

  it('preserves deletions (no zombie resurrection) for tappedWords, razMastered, and razCustomWords', () => {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    // Device A deleted "hat", unchecked "the", removed custom "jump" at t=2000
    const devA = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T08:00:00.000Z',
        tappedWords: ['cat'],
        tappedWordsMeta: {
          cat: { present: true, updatedAt: 1000 },
          hat: { present: false, updatedAt: 2000 },
        },
        razMastered: ['and'],
        razMasteredMeta: {
          and: { present: true, updatedAt: 1000 },
          the: { present: false, updatedAt: 2000 },
        },
        razCustomWords: ['look'],
        razCustomWordsMeta: {
          look: { present: true, updatedAt: 1000 },
          jump: { present: false, updatedAt: 2000 },
        },
      },
      now
    );
    // Device B still has older copies from t=1000, exported later at 10:00
    const devB = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T10:00:00.000Z',
        tappedWords: ['cat', 'hat'],
        tappedWordsMeta: {
          cat: { present: true, updatedAt: 1000 },
          hat: { present: true, updatedAt: 1000 },
        },
        razMastered: ['and', 'the'],
        razMasteredMeta: {
          and: { present: true, updatedAt: 1000 },
          the: { present: true, updatedAt: 1000 },
        },
        razCustomWords: ['look', 'jump'],
        razCustomWordsMeta: {
          look: { present: true, updatedAt: 1000 },
          jump: { present: true, updatedAt: 1000 },
        },
      },
      now
    );

    const merged = mergeProfileSnapshots(devA, devB, now);
    expect(merged.tappedWords).toEqual(['cat']);
    expect(merged.razMastered).toEqual(['and']);
    expect(merged.razCustomWords).toEqual(['look']);
  });

  it('merges meadowGear by per-slot edit timestamp (not snapshot export time) and preserves unequip', () => {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    // Device A edited cat -> 'hat' at t=5000 and unequipped frog (null) at t=6000, exported at 08:00
    const devA = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T08:00:00.000Z',
        meadowGear: { cat: 'hat' },
        meadowGearMeta: {
          cat: { accessoryId: 'hat', updatedAt: 5000 },
          frog: { accessoryId: null, updatedAt: 6000 },
        },
      },
      now
    );
    // Device B has stale cat -> 'crown' (t=1000) and frog -> 'scarf' (t=1000), but exported LATER at 10:00
    const devB = normalizeSnapshot(
      {
        updatedAt: '2026-12-16T10:00:00.000Z',
        meadowGear: { cat: 'crown', frog: 'scarf' },
        meadowGearMeta: {
          cat: { accessoryId: 'crown', updatedAt: 1000 },
          frog: { accessoryId: 'scarf', updatedAt: 1000 },
        },
      },
      now
    );

    const merged = mergeProfileSnapshots(devA, devB, now);
    expect(merged.meadowGear).toEqual({ cat: 'hat' });
    expect(merged.meadowGearMeta.frog).toEqual({ accessoryId: null, updatedAt: 6000 });
    expect(mergeProfileSnapshots(devB, devA, now).meadowGear).toEqual({ cat: 'hat' });
  });

  it('atomically rolls back ALL localStorage keys and returns { ok: false } if any write throws', () => {
    const profileId = 'p-atomic';
    const progressKey = getProgressStorageKey(profileId);
    const razMasteredKey = getRazMasteredStorageKey(profileId);

    // Seed original state before failed apply
    localStorage.setItem(progressKey, JSON.stringify({ completedStages: { 'unit-1': [0] }, stickers: ['cat'] }));
    localStorage.setItem(razMasteredKey, JSON.stringify(['the']));
    const origProgress = localStorage.getItem(progressKey);
    const origRazMastered = localStorage.getItem(razMasteredKey);

    // Fail on the 3rd setItem call (simulating QuotaExceededError mid-apply)
    const realSetItem = Storage.prototype.setItem;
    let callCount = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      callCount += 1;
      if (callCount === 3) {
        throw new Error('QuotaExceededError');
      }
      return realSetItem.call(this, k, v);
    });

    const incoming = normalizeSnapshot({
      completedStages: { 'unit-1': [0, 1, 2, 3] },
      stickers: ['cat', 'pig'],
      razMastered: ['the', 'and'],
    });

    const result = applyProfileSnapshot(profileId, incoming);
    expect(result.ok).toBe(false);

    // Verify exact rollback: key #1 (progress) restored, key #2 (streaks) removed since it was null
    expect(localStorage.getItem(progressKey)).toBe(origProgress);
    expect(localStorage.getItem(razMasteredKey)).toBe(origRazMastered);
    expect(localStorage.getItem('phonics_story_quest_streaks_v1')).toBeNull();
  });

  it('upgrades legacy v1 snapshots cleanly into v2 and round-trips export/apply', () => {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    const v1 = {
      schemaVersion: 1,
      updatedAt: '2026-12-16T08:00:00.000Z',
      completedStages: { 'unit-1': [0, 2] },
      stickers: ['cat'],
      tappedWords: ['mat'],
      meadowGear: { cat: 'crown' },
      streak: { streakDays: 3, lastReadDate: '2026-12-16' },
      dailyGoal: { todayCount: 2, todayDate: '2026-12-16' },
      razMastered: ['the'],
      razCustomWords: ['jump'],
    };

    const upgraded = normalizeSnapshot(v1, now);
    expect(upgraded.schemaVersion).toBe(PROGRESS_SNAPSHOT_SCHEMA_VERSION);
    expect(upgraded.activeDates).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(upgraded.streak.streakDays).toBe(3);

    const res = applyProfileSnapshot('p-v1-upgrade', upgraded, now);
    expect(res.ok).toBe(true);
    const exported = exportProfileSnapshot('p-v1-upgrade', now);
    expect(exported.completedStages).toEqual({ 'unit-1': [0, 2] });
    expect(exported.activeDates).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(exported.meadowGear).toEqual({ cat: 'crown' });
  });
});
