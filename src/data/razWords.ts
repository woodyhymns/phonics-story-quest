export interface RazDeck {
  level: 'A' | 'B' | 'C';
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
];

// Smart phonics chunker for arbitrary custom RAZ words (keeps sh/ch/th/ee/oo/ar/or together!)
const MULTI_GRAPHEMES = ['sh', 'ch', 'th', 'ee', 'oo', 'ar', 'or'];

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
