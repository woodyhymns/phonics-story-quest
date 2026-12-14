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

// Smart phonics chunker for arbitrary custom RAZ words (Level A-F digraphs & vowel teams!)
const MULTI_GRAPHEMES = [
  'sh', 'ch', 'th', 'wh', 'ck', 'ng',
  'ee', 'ea', 'oo', 'ai', 'ay', 'oa', 'ow', 'ou', 'oi', 'oy',
  'ar', 'or', 'er', 'ir', 'ur',
];

export function splitIntoSoundChunks(word: string): string[] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  const chunks: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (MULTI_GRAPHEMES.includes(pair)) {
      chunks.push(pair);
      i += 2;
    } else {
      chunks.push(clean[i]);
      i += 1;
    }
  }
  return chunks;
}
