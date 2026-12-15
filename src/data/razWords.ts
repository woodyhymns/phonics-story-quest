export type RazLevel = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface RazDeck {
  level: RazLevel;
  title: string;
  subtitle: string;
  accent: string;
  words: string[];
}

export const RAZ_DECKS: RazDeck[] = [
  {
    level: 'A',
    title: 'Level A',
    subtitle: 'First High-Frequency Words',
    accent: 'bg-[#D97757]',
    words: ['a', 'the', 'I', 'see', 'is', 'in', 'on', 'to', 'we', 'go', 'can', 'my', 'it', 'at', 'up', 'and'],
  },
  {
    level: 'B',
    title: 'Level B',
    subtitle: 'Early Reader Connectors',
    accent: 'bg-[#6395B8]',
    words: ['he', 'she', 'you', 'look', 'like', 'play', 'big', 'red', 'for', 'has', 'with', 'by', 'no', 'come', 'here', 'this'],
  },
  {
    level: 'C',
    title: 'Level C',
    subtitle: 'Storybook Fluency Words',
    accent: 'bg-[#6B9B7B]',
    words: ['they', 'said', 'are', 'was', 'have', 'little', 'out', 'all', 'what', 'where', 'down', 'into', 'want', 'make', 'good', 'eat'],
  },
  {
    level: 'D',
    title: 'Level D',
    subtitle: 'Growing Reader Vocabulary',
    accent: 'bg-[#D87A88]',
    words: ['about', 'after', 'again', 'could', 'every', 'find', 'from', 'give', 'just', 'know', 'live', 'many', 'new', 'old', 'over', 'some'],
  },
  {
    level: 'E',
    title: 'Level E',
    subtitle: 'Fluent Sentence Builders',
    accent: 'bg-[#D99B3B]',
    words: ['around', 'away', 'because', 'before', 'best', 'both', 'does', 'fast', 'first', 'found', 'green', 'long', 'much', 'never', 'right', 'think'],
  },
  {
    level: 'F',
    title: 'Level F',
    subtitle: 'Independent Story Words',
    accent: 'bg-[#8E74A8]',
    words: ['always', 'bring', 'clean', 'draw', 'drink', 'eight', 'fall', 'full', 'grow', 'hold', 'keep', 'kind', 'laugh', 'light', 'myself', 'today'],
  },
];

export interface RazSoundTile {
  letters: string;
  soundKey: string;
}

// Plain strings use their own recording. Pairs retain the printed spelling
// while choosing a different recording (or the existing silent-e chime).
type TileSpec = string | readonly [letters: string, soundKey: string];
const silentE = ['e', 'silent'] as const;
const voicedTh = ['th', 'th_voiced'] as const;
const schwaA = ['a', 'schwa'] as const;

const WORD_TILES = new Map<string, readonly TileSpec[]>([
  ['a', [['a', 'a_long']]],
  ['i', [['i', 'i_long']]],
  ['the', [voicedTh, ['e', 'schwa']]],
  ['is', ['i', ['s', 'z']]],
  ['to', ['t', ['o', 'oo']]],
  ['we', ['w', ['e', 'ee']]],
  ['go', ['g', ['o', 'oa']]],
  ['my', ['m', ['y', 'i_long']]],
  ['he', ['h', ['e', 'ee']]],
  ['she', ['sh', ['e', 'ee']]],
  ['you', ['y', ['ou', 'oo']]],
  ['has', ['h', 'a', ['s', 'z']]],
  ['by', ['b', ['y', 'i_long']]],
  ['no', ['n', ['o', 'oa']]],
  ['come', ['c', ['o', 'u'], 'm', silentE]],
  ['here', ['h', ['e', 'ee'], 'r', silentE]],
  ['this', [voicedTh, 'i', 's']],
  ['they', [voicedTh, ['ey', 'ay']]],
  ['said', ['s', ['ai', 'e'], 'd']],
  ['are', ['ar', silentE]],
  ['was', ['w', ['a', 'u'], ['s', 'z']]],
  ['have', ['h', 'a', 'v', silentE]],
  ['little', ['l', 'i', ['tt', 't'], ['le', 'l']]],
  ['all', [['a', 'aw'], ['ll', 'l']]],
  ['what', ['wh', ['a', 'u'], 't']],
  ['where', ['wh', 'e', 'r', silentE]],
  ['into', ['i', 'n', 't', ['o', 'oo']]],
  ['want', ['w', ['a', 'o'], 'n', 't']],
  ['about', [schwaA, 'b', 'ou', 't']],
  ['again', [schwaA, 'g', ['ai', 'e'], 'n']],
  ['could', ['c', ['oul', 'oo_short'], 'd']],
  ['every', ['e', 'v', 'er', ['y', 'ee']]],
  ['find', ['f', ['i', 'i_long'], 'n', 'd']],
  ['from', ['f', 'r', ['o', 'u'], 'm']],
  ['give', ['g', 'i', 'v', silentE]],
  ['know', [['kn', 'n'], 'ow']],
  ['live', ['l', 'i', 'v', silentE]],
  ['many', ['m', ['a', 'e'], 'n', ['y', 'ee']]],
  ['new', ['n', ['ew', 'oo']]],
  ['old', [['o', 'oa'], 'l', 'd']],
  ['over', [['o', 'oa'], 'v', 'er']],
  ['some', ['s', ['o', 'u'], 'm', silentE]],
  ['around', [schwaA, 'r', 'ou', 'n', 'd']],
  ['away', [schwaA, 'w', 'ay']],
  ['because', ['b', ['e', 'i'], 'c', ['au', 'u'], ['s', 'z'], silentE]],
  ['before', ['b', ['e', 'i'], 'f', 'or', silentE]],
  ['both', ['b', ['o', 'oa'], 'th']],
  ['does', ['d', ['oe', 'u'], ['s', 'z']]],
  ['long', ['l', ['o', 'aw'], 'ng']],
  ['think', ['th', 'i', ['n', 'ng'], 'k']],
  ['always', [['a', 'aw'], 'l', 'w', 'ay', ['s', 'z']]],
  ['drink', ['d', 'r', 'i', ['n', 'ng'], 'k']],
  ['eight', [['eigh', 'a_long'], 't']],
  ['fall', ['f', ['a', 'aw'], ['ll', 'l']]],
  ['full', ['f', ['u', 'oo_short'], ['ll', 'l']]],
  ['hold', ['h', ['o', 'oa'], 'l', 'd']],
  ['kind', ['k', ['i', 'i_long'], 'n', 'd']],
  ['laugh', ['l', ['au', 'a'], ['gh', 'f']]],
  ['myself', ['m', ['y', 'i_long'], 's', 'e', 'l', 'f']],
  ['today', ['t', ['o', 'schwa'], 'd', 'ay']],
  // Common custom words that would otherwise trigger the wrong vowel rule.
  ['love', ['l', ['o', 'u'], 'v', silentE]],
  ['done', ['d', ['o', 'u'], 'n', silentE]],
  ['gone', ['g', 'o', 'n', silentE]],
  ['head', ['h', ['ea', 'e'], 'd']],
  ['bread', ['b', 'r', ['ea', 'e'], 'd']],
  ['put', ['p', ['u', 'oo_short'], 't']],
  ['would', ['w', ['oul', 'oo_short'], 'd']],
  ['should', ['sh', ['oul', 'oo_short'], 'd']],
  ['there', [voicedTh, 'e', 'r', silentE]],
  ['these', [voicedTh, ['e', 'ee'], ['s', 'z'], silentE]],
  ['those', [voicedTh, ['o', 'oa'], ['s', 'z'], silentE]],
  ['them', [voicedTh, 'e', 'm']],
  ['then', [voicedTh, 'e', 'n']],
  ['that', [voicedTh, 'a', 't']],
  ['cookie', ['c', ['oo', 'oo_short'], 'k', ['ie', 'ee']]],
  ['looked', ['l', ['oo', 'oo_short'], 'k', ['ed', 't']]],
  ['wool', ['w', ['oo', 'oo_short'], ['ll', 'l']]],
  ['be', ['b', ['e', 'ee']]],
  ['me', ['m', ['e', 'ee']]],
  ['use', [['u', 'u_long'], 's', silentE]],
  ['blue', ['b', 'l', ['ue', 'oo']]],
]);

const SHORT_OO_WORDS = new Set([
  'book', 'books', 'look', 'looks', 'took', 'cook', 'cooks', 'foot', 'wood',
  'hood', 'hook', 'shook', 'stood', 'brook', 'crook', 'good', 'looking', 'cooking',
]);
const OW_AS_OU = new Set([
  'cow', 'how', 'now', 'owl', 'town', 'down', 'brown', 'clown', 'crown', 'flower',
]);
const VCE_VOWELS = new Map([
  ['a', 'a_long'], ['e', 'ee'], ['i', 'i_long'], ['o', 'oa'], ['u', 'u_long'],
]);
const GRAPHEMES = [
  'igh', 'sh', 'ch', 'th', 'wh', 'ck', 'ng', 'qu', 'ee', 'ea', 'oo', 'ai', 'ay',
  'oa', 'ow', 'ou', 'oi', 'oy', 'ar', 'or', 'er', 'ir', 'ur', 'aw',
];

export function getRazSoundTiles(word: string): RazSoundTile[] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  const preset = WORD_TILES.get(clean);
  if (preset) {
    return preset.map((part) => typeof part === 'string'
      ? { letters: part, soundKey: part }
      : { letters: part[0], soundKey: part[1] });
  }

  // Consume the onset (including qu) and vowel teams before checking VCe.
  // For example, 'quite' has qu + i + t + e, while 'goose' keeps oo.
  const tiles: RazSoundTile[] = [];
  for (let i = 0; i < clean.length;) {
    const tail = clean.slice(i);
    const longSound = VCE_VOWELS.get(tail[0]);
    if (longSound && /^.[b-df-hj-np-tv-z]e$/.test(tail)) {
      const [vowel, consonant] = tail;
      const longVowel = /[rl]u.e$/.test(clean) ? 'oo' : longSound;
      const middle = consonant === 'c' ? 's' : consonant === 'g' ? 'j' : consonant;
      tiles.push(
        { letters: vowel, soundKey: longVowel },
        { letters: consonant, soundKey: middle },
        { letters: 'e', soundKey: 'silent' },
      );
      break;
    }
    const letters = GRAPHEMES.find((ch) => tail.startsWith(ch)) ?? clean[i];
    let soundKey = letters;
    if (letters === 'qu') soundKey = 'q'; // One /kw/ clip for both letters.
    if (letters === 'igh') soundKey = 'i_long';
    if (letters === 'oo' && SHORT_OO_WORDS.has(clean)) soundKey = 'oo_short';
    if (letters === 'ow' && OW_AS_OU.has(clean)) soundKey = 'ou';
    if (letters === 'e' && i > 0 && i === clean.length - 1) soundKey = 'silent';
    tiles.push({ letters, soundKey });
    i += letters.length;
  }
  return tiles;
}

// Keep the spelling-only API for existing callers.
export function splitIntoSoundChunks(word: string): string[] {
  return getRazSoundTiles(word).map(({ letters }) => letters);
}
