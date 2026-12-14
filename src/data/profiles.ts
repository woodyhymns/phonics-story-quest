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

export function getProfileSummaryStats(profileId: string): { stars: number; stickers: number } {
  try {
    const raw = localStorage.getItem(getProgressStorageKey(profileId));
    if (!raw) return { stars: 0, stickers: 0 };
    const parsed = JSON.parse(raw);
    const completed = parsed?.completedStages && typeof parsed.completedStages === 'object'
      ? parsed.completedStages
      : {};
    const stars = Object.values(completed).reduce<number>(
      (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );
    const stickers = Array.isArray(parsed?.stickers) ? parsed.stickers.length : 0;
    return { stars, stickers };
  } catch {
    return { stars: 0, stickers: 0 };
  }
}
