/**
 * Shared phonics visual & shuffling helpers so Stage 2 (Blend), Stage 3 (Spell),
 * and Stage 4 (MiniBook Sound-Out) always stay 100% visually consistent.
 */
export const VOWEL_GRAPHEMES = new Set([
  'a', 'e', 'i', 'o', 'u',
  'ee', 'ea', 'oo',
  'ar', 'or', 'er', 'ir', 'ur',
  'ai', 'ay', 'oa', 'ow', 'oi', 'oy', 'igh', 'ou', 'aw', 'au', 'ew', 'ue',
]);

/**
 * Splits silent-letter digraphs (kn -> silent 'k' + 'n', wr -> silent 'w' + 'r')
 * so children can visually see which letter stays quiet.
 */
export function splitSilentPrefix(grapheme: string): { silent: string; spoken: string } | null {
  const lower = grapheme.toLowerCase();
  if (lower === 'kn') return { silent: grapheme[0], spoken: grapheme.slice(1) };
  if (lower === 'wr') return { silent: grapheme[0], spoken: grapheme.slice(1) };
  return null;
}

/**
 * Deterministic Fisher-Yates shuffle seeded by a string key (e.g. quiz id or deck id).
 * Prevents predictable answer positions (e.g. always index 0 or L-R-L-R) while keeping
 * unit/E2E test runs reproducible.
 */
export function deterministicShuffle<T>(items: readonly T[], seedKey: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = (hash >>> 0) || 1;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
