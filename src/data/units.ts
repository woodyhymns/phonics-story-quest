export interface PhonemeInfo {
  letter: string;       // Grapheme shown on tile/bubble: e.g. 'a', 'sh', 'ee', 'ar'
  soundKey?: string;    // Audio file key if different from letter (e.g. 'a_long')
  ipa: string;
  isVowel?: boolean;
  isContinuous?: boolean;
}

export interface PhonicsWord {
  word: string;
  letters: string[];     // Grapheme tiles: e.g. ['f','i','sh'] or ['c','a','k','e'] or ['b','ee']
  soundKeys?: string[];  // Optional per-tile audio keys (e.g. ['c','a_long','k','silent'])
  illustration: string;
}

export interface HeartWordPart {
  text: string;
  isHeart?: boolean;
}

export interface HeartWord {
  word: string;
  parts: HeartWordPart[];
}

export interface StoryToken {
  text: string;
  cleanWord: string;
  type: 'cvc' | 'heart';
  letters?: string[];
  soundKeys?: string[];
}

export interface StoryPage {
  id: string;
  scene: string;
  sentence: string;
  tokens: StoryToken[];
}

export interface PhonicsUnit {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  storyHook: string;
  talkQuestion: string;
  focusBadge: string;
  levelTag: 'CVC' | 'CCVC' | 'Digraphs' | 'Magic E' | 'Vowels' | 'R-Vowel';
  mascot: string;
  stickerId: string;
  stickerName: string;
  phonemes: PhonemeInfo[];
  words: PhonicsWord[];
  heartWords: HeartWord[];
  story: StoryPage[];
  parentGuide: {
    goal: string;
    soundTip: string;
    howToHelp: string;
  };
}

export const UNITS: PhonicsUnit[] = [
  {
    id: 'unit-1',
    number: 1,
    title: 'The Fat Cat',
    subtitle: 'Short a Adventure',
    storyHook: 'Who is hiding under the blue hat?',
    talkQuestion: 'What silly thing would you hide under a big hat?',
    focusBadge: 'Short a /æ/',
    levelTag: 'CVC',
    mascot: 'cat',
    stickerId: 'sticker-cat',
    stickerName: 'Sunny Cat',
    phonemes: [
      { letter: 'a', ipa: '/æ/', isVowel: true, isContinuous: true },
      { letter: 's', ipa: '/s/', isContinuous: true },
      { letter: 'm', ipa: '/m/', isContinuous: true },
      { letter: 'f', ipa: '/f/', isContinuous: true },
      { letter: 'r', ipa: '/r/', isContinuous: true },
      { letter: 't', ipa: '/t/' },
    ],
    words: [
      { word: 'sat', letters: ['s', 'a', 't'], illustration: 'sat' },
      { word: 'mat', letters: ['m', 'a', 't'], illustration: 'mat' },
      { word: 'fat', letters: ['f', 'a', 't'], illustration: 'fat' },
      { word: 'cat', letters: ['c', 'a', 't'], illustration: 'cat' },
      { word: 'hat', letters: ['h', 'a', 't'], illustration: 'hat' },
      { word: 'rat', letters: ['r', 'a', 't'], illustration: 'rat' },
      { word: 'nap', letters: ['n', 'a', 'p'], illustration: 'nap' },
    ],
    heartWords: [
      { word: 'a', parts: [{ text: 'a', isHeart: true }] },
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
      { word: 'oh', parts: [{ text: 'o' }, { text: 'h', isHeart: true }] },
      { word: 'no', parts: [{ text: 'n' }, { text: 'o', isHeart: true }] },
    ],
    story: [
      {
        id: 'u1_p1',
        scene: 'u1_p1',
        sentence: 'A fat cat in a hat.',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'fat', cleanWord: 'fat', type: 'cvc', letters: ['f', 'a', 't'] },
          { text: 'cat', cleanWord: 'cat', type: 'cvc', letters: ['c', 'a', 't'] },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'hat.', cleanWord: 'hat', type: 'cvc', letters: ['h', 'a', 't'] },
        ],
      },
      {
        id: 'u1_p2',
        scene: 'u1_p2',
        sentence: 'The cat sat on a mat.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'cat', cleanWord: 'cat', type: 'cvc', letters: ['c', 'a', 't'] },
          { text: 'sat', cleanWord: 'sat', type: 'cvc', letters: ['s', 'a', 't'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'mat.', cleanWord: 'mat', type: 'cvc', letters: ['m', 'a', 't'] },
        ],
      },
      {
        id: 'u1_p4',
        scene: 'u1_p4',
        sentence: 'Oh no! A rat ran on the mat!',
        tokens: [
          { text: 'Oh', cleanWord: 'oh', type: 'heart' },
          { text: 'no!', cleanWord: 'no', type: 'heart' },
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'rat', cleanWord: 'rat', type: 'cvc', letters: ['r', 'a', 't'] },
          { text: 'ran', cleanWord: 'ran', type: 'cvc', letters: ['r', 'a', 'n'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'mat!', cleanWord: 'mat', type: 'cvc', letters: ['m', 'a', 't'] },
        ],
      },
      {
        id: 'u1_p5',
        scene: 'u1_p5',
        sentence: 'The fat cat ran and ran!',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'fat', cleanWord: 'fat', type: 'cvc', letters: ['f', 'a', 't'] },
          { text: 'cat', cleanWord: 'cat', type: 'cvc', letters: ['c', 'a', 't'] },
          { text: 'ran', cleanWord: 'ran', type: 'cvc', letters: ['r', 'a', 'n'] },
          { text: 'and', cleanWord: 'and', type: 'cvc', letters: ['a', 'n', 'd'] },
          { text: 'ran!', cleanWord: 'ran', type: 'cvc', letters: ['r', 'a', 'n'] },
        ],
      },
      {
        id: 'u1_p6',
        scene: 'u1_p6',
        sentence: 'The hat sat on the rat!',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'hat', cleanWord: 'hat', type: 'cvc', letters: ['h', 'a', 't'] },
          { text: 'sat', cleanWord: 'sat', type: 'cvc', letters: ['s', 'a', 't'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'rat!', cleanWord: 'rat', type: 'cvc', letters: ['r', 'a', 't'] },
        ],
      },
      {
        id: 'u1_p3',
        scene: 'u1_p3',
        sentence: 'Nap, fat cat, nap!',
        tokens: [
          { text: 'Nap,', cleanWord: 'nap', type: 'cvc', letters: ['n', 'a', 'p'] },
          { text: 'fat', cleanWord: 'fat', type: 'cvc', letters: ['f', 'a', 't'] },
          { text: 'cat,', cleanWord: 'cat', type: 'cvc', letters: ['c', 'a', 't'] },
          { text: 'nap!', cleanWord: 'nap', type: 'cvc', letters: ['n', 'a', 'p'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Master short /æ/ and blend -at / -ap / -an word chains to read a complete 6-page story.',
      soundTip: 'Keep consonant sounds short and clipped. Stretch continuous sounds like /s/, /m/, /r/ smoothly into /æ/.',
      howToHelp: 'Try the Record button on each book page so she can hear herself read the story aloud!',
    },
  },
  {
    id: 'unit-2',
    number: 2,
    title: 'The Big Pig',
    subtitle: 'Short i Adventure',
    storyHook: 'Who jumped into the big mud pit?',
    talkQuestion: 'Who else might come visit the pig in the mud pit?',
    focusBadge: 'Short i /ɪ/',
    levelTag: 'CVC',
    mascot: 'pig',
    stickerId: 'sticker-pig',
    stickerName: 'Champ Pig',
    phonemes: [
      { letter: 'i', ipa: '/ɪ/', isVowel: true, isContinuous: true },
      { letter: 'w', ipa: '/w/', isContinuous: true },
      { letter: 'p', ipa: '/p/' },
      { letter: 'b', ipa: '/b/' },
      { letter: 'd', ipa: '/d/' },
      { letter: 'g', ipa: '/g/' },
    ],
    words: [
      { word: 'sit', letters: ['s', 'i', 't'], illustration: 'sit' },
      { word: 'pit', letters: ['p', 'i', 't'], illustration: 'pit' },
      { word: 'pig', letters: ['p', 'i', 'g'], illustration: 'pig' },
      { word: 'big', letters: ['b', 'i', 'g'], illustration: 'big' },
      { word: 'dig', letters: ['d', 'i', 'g'], illustration: 'dig' },
      { word: 'win', letters: ['w', 'i', 'n'], illustration: 'win' },
    ],
    heartWords: [
      { word: 'is', parts: [{ text: 'i' }, { text: 's', isHeart: true }] },
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
      { word: 'a', parts: [{ text: 'a', isHeart: true }] },
    ],
    story: [
      {
        id: 'u2_p1',
        scene: 'u2_p1',
        sentence: 'The pig is big.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'pig', cleanWord: 'pig', type: 'cvc', letters: ['p', 'i', 'g'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'big.', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
        ],
      },
      {
        id: 'u2_p2',
        scene: 'u2_p2',
        sentence: 'The big pig can dig a pit.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'pig', cleanWord: 'pig', type: 'cvc', letters: ['p', 'i', 'g'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'dig', cleanWord: 'dig', type: 'cvc', letters: ['d', 'i', 'g'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'pit.', cleanWord: 'pit', type: 'cvc', letters: ['p', 'i', 't'] },
        ],
      },
      {
        id: 'u2_p4',
        scene: 'u2_p4',
        sentence: 'Dig, dig! The pit is big!',
        tokens: [
          { text: 'Dig,', cleanWord: 'dig', type: 'cvc', letters: ['d', 'i', 'g'] },
          { text: 'dig!', cleanWord: 'dig', type: 'cvc', letters: ['d', 'i', 'g'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'pit', cleanWord: 'pit', type: 'cvc', letters: ['p', 'i', 't'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'big!', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
        ],
      },
      {
        id: 'u2_p5',
        scene: 'u2_p5',
        sentence: 'A red bug is in the pit!',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'bug', cleanWord: 'bug', type: 'cvc', letters: ['b', 'u', 'g'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'pit!', cleanWord: 'pit', type: 'cvc', letters: ['p', 'i', 't'] },
        ],
      },
      {
        id: 'u2_p6',
        scene: 'u2_p6',
        sentence: 'The pig and the bug sit in the pit.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'pig', cleanWord: 'pig', type: 'cvc', letters: ['p', 'i', 'g'] },
          { text: 'and', cleanWord: 'and', type: 'cvc', letters: ['a', 'n', 'd'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'bug', cleanWord: 'bug', type: 'cvc', letters: ['b', 'u', 'g'] },
          { text: 'sit', cleanWord: 'sit', type: 'cvc', letters: ['s', 'i', 't'] },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'pit.', cleanWord: 'pit', type: 'cvc', letters: ['p', 'i', 't'] },
        ],
      },
      {
        id: 'u2_p3',
        scene: 'u2_p3',
        sentence: 'Sit in the pit! The big pig can win!',
        tokens: [
          { text: 'Sit', cleanWord: 'sit', type: 'cvc', letters: ['s', 'i', 't'] },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'pit!', cleanWord: 'pit', type: 'cvc', letters: ['p', 'i', 't'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'pig', cleanWord: 'pig', type: 'cvc', letters: ['p', 'i', 'g'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'win!', cleanWord: 'win', type: 'cvc', letters: ['w', 'i', 'n'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Master short /ɪ/ and notice how changing one letter creates new words (pig → big → dig).',
      soundTip: 'Short i /ɪ/ is quick and relaxed. Point out the difference between b and d in Sound Boxes.',
      howToHelp: 'In "is", the letter s makes a /z/ sound — that is why it has a little heart above it!',
    },
  },
  {
    id: 'unit-3',
    number: 3,
    title: 'Dog in the Sun',
    subtitle: 'Short o & u Mix',
    storyHook: 'What did the puppy spot on the log?',
    talkQuestion: 'What fun game do you like to play in the warm sun?',
    focusBadge: 'Short o & u',
    levelTag: 'CVC',
    mascot: 'dog',
    stickerId: 'sticker-dog',
    stickerName: 'Happy Dog',
    phonemes: [
      { letter: 'o', ipa: '/ɑ/', isVowel: true, isContinuous: true },
      { letter: 'u', ipa: '/ʌ/', isVowel: true, isContinuous: true },
      { letter: 'l', ipa: '/l/', isContinuous: true },
      { letter: 'r', ipa: '/r/', isContinuous: true },
      { letter: 'h', ipa: '/h/', isContinuous: true },
      { letter: 'd', ipa: '/d/' },
    ],
    words: [
      { word: 'sun', letters: ['s', 'u', 'n'], illustration: 'sun' },
      { word: 'fun', letters: ['f', 'u', 'n'], illustration: 'fun' },
      { word: 'run', letters: ['r', 'u', 'n'], illustration: 'run' },
      { word: 'log', letters: ['l', 'o', 'g'], illustration: 'log' },
      { word: 'dog', letters: ['d', 'o', 'g'], illustration: 'dog' },
      { word: 'hot', letters: ['h', 'o', 't'], illustration: 'hot' },
    ],
    heartWords: [
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
      { word: 'is', parts: [{ text: 'i' }, { text: 's', isHeart: true }] },
      { word: 'a', parts: [{ text: 'a', isHeart: true }] },
    ],
    story: [
      {
        id: 'u3_p1',
        scene: 'u3_p1',
        sentence: 'The sun is hot.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'sun', cleanWord: 'sun', type: 'cvc', letters: ['s', 'u', 'n'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'hot.', cleanWord: 'hot', type: 'cvc', letters: ['h', 'o', 't'] },
        ],
      },
      {
        id: 'u3_p2',
        scene: 'u3_p2',
        sentence: 'The dog is on a log.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'dog', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'log.', cleanWord: 'log', type: 'cvc', letters: ['l', 'o', 'g'] },
        ],
      },
      {
        id: 'u3_p4',
        scene: 'u3_p4',
        sentence: 'A red bug is on the log!',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'bug', cleanWord: 'bug', type: 'cvc', letters: ['b', 'u', 'g'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'log!', cleanWord: 'log', type: 'cvc', letters: ['l', 'o', 'g'] },
        ],
      },
      {
        id: 'u3_p5',
        scene: 'u3_p5',
        sentence: 'Hop, dog, hop! The dog can hop!',
        tokens: [
          { text: 'Hop,', cleanWord: 'hop', type: 'cvc', letters: ['h', 'o', 'p'] },
          { text: 'dog,', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'hop!', cleanWord: 'hop', type: 'cvc', letters: ['h', 'o', 'p'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'dog', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'hop!', cleanWord: 'hop', type: 'cvc', letters: ['h', 'o', 'p'] },
        ],
      },
      {
        id: 'u3_p6',
        scene: 'u3_p6',
        sentence: 'The dog dug in the mud!',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'dog', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'dug', cleanWord: 'dug', type: 'cvc', letters: ['d', 'u', 'g'] },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'mud!', cleanWord: 'mud', type: 'cvc', letters: ['m', 'u', 'd'] },
        ],
      },
      {
        id: 'u3_p3',
        scene: 'u3_p3',
        sentence: 'Run, dog, run! The sun is fun!',
        tokens: [
          { text: 'Run,', cleanWord: 'run', type: 'cvc', letters: ['r', 'u', 'n'] },
          { text: 'dog,', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'run!', cleanWord: 'run', type: 'cvc', letters: ['r', 'u', 'n'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'sun', cleanWord: 'sun', type: 'cvc', letters: ['s', 'u', 'n'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'fun!', cleanWord: 'fun', type: 'cvc', letters: ['f', 'u', 'n'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Distinguish short o (/ɑ/) vs. short u (/ʌ/) inside mixed CVC words and read a 6-page story.',
      soundTip: 'Notice how the mouth opens wide for o (dog, hot, hop) and stays relaxed for u (sun, fun, mud).',
      howToHelp: 'Encourage her to check the middle vowel carefully before blending!',
    },
  },
  {
    id: 'unit-4',
    number: 4,
    title: 'Frog at the Pond',
    subtitle: 'CCVC Blends Quest',
    storyHook: 'Can Frog reach the big purple plum?',
    talkQuestion: 'If you were a frog at the pond, where would you swim?',
    focusBadge: 'CCVC Blends',
    levelTag: 'CCVC',
    mascot: 'frog',
    stickerId: 'sticker-frog',
    stickerName: 'Pond Frog',
    phonemes: [
      { letter: 'f', ipa: '/f/', isContinuous: true },
      { letter: 'r', ipa: '/r/', isContinuous: true },
      { letter: 's', ipa: '/s/', isContinuous: true },
      { letter: 'w', ipa: '/w/', isContinuous: true },
      { letter: 'l', ipa: '/l/', isContinuous: true },
      { letter: 'p', ipa: '/p/' },
    ],
    words: [
      { word: 'frog', letters: ['f', 'r', 'o', 'g'], illustration: 'frog' },
      { word: 'swim', letters: ['s', 'w', 'i', 'm'], illustration: 'swim' },
      { word: 'spot', letters: ['s', 'p', 'o', 't'], illustration: 'spot' },
      { word: 'stop', letters: ['s', 't', 'o', 'p'], illustration: 'stop' },
      { word: 'plum', letters: ['p', 'l', 'u', 'm'], illustration: 'plum' },
      { word: 'clap', letters: ['c', 'l', 'a', 'p'], illustration: 'clap' },
    ],
    heartWords: [
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
      { word: 'has', parts: [{ text: 'h' }, { text: 'a' }, { text: 's', isHeart: true }] },
      { word: 'for', parts: [{ text: 'f' }, { text: 'or', isHeart: true }] },
      { word: 'a', parts: [{ text: 'a', isHeart: true }] },
    ],
    story: [
      {
        id: 'u4_p1',
        scene: 'u4_p1',
        sentence: 'A big frog sat on a log.',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'frog', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'sat', cleanWord: 'sat', type: 'cvc', letters: ['s', 'a', 't'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'log.', cleanWord: 'log', type: 'cvc', letters: ['l', 'o', 'g'] },
        ],
      },
      {
        id: 'u4_p2',
        scene: 'u4_p2',
        sentence: 'The frog has a red spot.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'frog', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'has', cleanWord: 'has', type: 'heart' },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'spot.', cleanWord: 'spot', type: 'cvc', letters: ['s', 'p', 'o', 't'] },
        ],
      },
      {
        id: 'u4_p3',
        scene: 'u4_p3',
        sentence: 'Plop! The frog can swim!',
        tokens: [
          { text: 'Plop!', cleanWord: 'plop', type: 'cvc', letters: ['p', 'l', 'o', 'p'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'frog', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'swim!', cleanWord: 'swim', type: 'cvc', letters: ['s', 'w', 'i', 'm'] },
        ],
      },
      {
        id: 'u4_p4',
        scene: 'u4_p4',
        sentence: 'Stop, frog, stop! A big plum!',
        tokens: [
          { text: 'Stop,', cleanWord: 'stop', type: 'cvc', letters: ['s', 't', 'o', 'p'] },
          { text: 'frog,', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'stop!', cleanWord: 'stop', type: 'cvc', letters: ['s', 't', 'o', 'p'] },
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'plum!', cleanWord: 'plum', type: 'cvc', letters: ['p', 'l', 'u', 'm'] },
        ],
      },
      {
        id: 'u4_p5',
        scene: 'u4_p5',
        sentence: 'The frog has a big plum!',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'frog', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'has', cleanWord: 'has', type: 'heart' },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'plum!', cleanWord: 'plum', type: 'cvc', letters: ['p', 'l', 'u', 'm'] },
        ],
      },
      {
        id: 'u4_p6',
        scene: 'u4_p6',
        sentence: 'Swim, frog, swim! Clap for the frog!',
        tokens: [
          { text: 'Swim,', cleanWord: 'swim', type: 'cvc', letters: ['s', 'w', 'i', 'm'] },
          { text: 'frog,', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'swim!', cleanWord: 'swim', type: 'cvc', letters: ['s', 'w', 'i', 'm'] },
          { text: 'Clap', cleanWord: 'clap', type: 'cvc', letters: ['c', 'l', 'a', 'p'] },
          { text: 'for', cleanWord: 'for', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'frog!', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Level up to 4-sound CCVC consonant blends (fr-, sw-, sp-, st-, pl-, cl-)!',
      soundTip: 'Each consonant in a blend keeps its own sound — slide /f/ smoothly into /r/ (f-r-o-g).',
      howToHelp: 'This is a wonderful next step once 3-letter CVC words feel easy!',
    },
  },
  // ========== UNIT 5: DIGRAPHS (sh, ch, th) ==========
  {
    id: 'unit-5',
    number: 5,
    title: 'Fish on a Ship',
    subtitle: 'sh · ch · th Digraphs',
    storyHook: 'What does Fish share with Moth?',
    talkQuestion: 'What snack would you bring on a toy sailboat?',
    focusBadge: 'sh · ch · th',
    levelTag: 'Digraphs',
    mascot: 'fish',
    stickerId: 'sticker-fish',
    stickerName: 'Sailor Fish',
    phonemes: [
      { letter: 'sh', ipa: '/ʃ/', isContinuous: true },
      { letter: 'ch', ipa: '/tʃ/' },
      { letter: 'th', ipa: '/θ/', isContinuous: true },
      { letter: 'f', ipa: '/f/', isContinuous: true },
      { letter: 'm', ipa: '/m/', isContinuous: true },
      { letter: 'p', ipa: '/p/' },
    ],
    words: [
      { word: 'fish', letters: ['f', 'i', 'sh'], illustration: 'fish' },
      { word: 'ship', letters: ['sh', 'i', 'p'], illustration: 'ship' },
      { word: 'shop', letters: ['sh', 'o', 'p'], illustration: 'shop' },
      { word: 'chip', letters: ['ch', 'i', 'p'], illustration: 'chip' },
      { word: 'chat', letters: ['ch', 'a', 't'], illustration: 'chat' },
      { word: 'moth', letters: ['m', 'o', 'th'], illustration: 'moth' },
    ],
    heartWords: [
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
      { word: 'she', parts: [{ text: 'sh' }, { text: 'e', isHeart: true }] },
      { word: 'too', parts: [{ text: 't' }, { text: 'oo', isHeart: true }] },
      { word: 'has', parts: [{ text: 'h' }, { text: 'a' }, { text: 's', isHeart: true }] },
    ],
    story: [
      {
        id: 'u5_p1',
        scene: 'u5_p1',
        sentence: 'A big ship is at the shop.',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'ship', cleanWord: 'ship', type: 'cvc', letters: ['sh', 'i', 'p'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'at', cleanWord: 'at', type: 'cvc', letters: ['a', 't'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'shop.', cleanWord: 'shop', type: 'cvc', letters: ['sh', 'o', 'p'] },
        ],
      },
      {
        id: 'u5_p2',
        scene: 'u5_p2',
        sentence: 'A red fish is on the ship!',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'fish', cleanWord: 'fish', type: 'cvc', letters: ['f', 'i', 'sh'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'ship!', cleanWord: 'ship', type: 'cvc', letters: ['sh', 'i', 'p'] },
        ],
      },
      {
        id: 'u5_p3',
        scene: 'u5_p3',
        sentence: 'A moth sat on the ship, too.',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'moth', cleanWord: 'moth', type: 'cvc', letters: ['m', 'o', 'th'] },
          { text: 'sat', cleanWord: 'sat', type: 'cvc', letters: ['s', 'a', 't'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'ship,', cleanWord: 'ship', type: 'cvc', letters: ['sh', 'i', 'p'] },
          { text: 'too.', cleanWord: 'too', type: 'heart' },
        ],
      },
      {
        id: 'u5_p4',
        scene: 'u5_p4',
        sentence: 'The fish and the moth can chat!',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'fish', cleanWord: 'fish', type: 'cvc', letters: ['f', 'i', 'sh'] },
          { text: 'and', cleanWord: 'and', type: 'cvc', letters: ['a', 'n', 'd'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'moth', cleanWord: 'moth', type: 'cvc', letters: ['m', 'o', 'th'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'chat!', cleanWord: 'chat', type: 'cvc', letters: ['ch', 'a', 't'] },
        ],
      },
      {
        id: 'u5_p5',
        scene: 'u5_p5',
        sentence: 'She has a chip for the moth.',
        tokens: [
          { text: 'She', cleanWord: 'she', type: 'heart' },
          { text: 'has', cleanWord: 'has', type: 'heart' },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'chip', cleanWord: 'chip', type: 'cvc', letters: ['ch', 'i', 'p'] },
          { text: 'for', cleanWord: 'for', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'moth.', cleanWord: 'moth', type: 'cvc', letters: ['m', 'o', 'th'] },
        ],
      },
      {
        id: 'u5_p6',
        scene: 'u5_p6',
        sentence: 'Wish, fish, wish! Fun with the moth!',
        tokens: [
          { text: 'Wish,', cleanWord: 'wish', type: 'cvc', letters: ['w', 'i', 'sh'] },
          { text: 'fish,', cleanWord: 'fish', type: 'cvc', letters: ['f', 'i', 'sh'] },
          { text: 'wish!', cleanWord: 'wish', type: 'cvc', letters: ['w', 'i', 'sh'] },
          { text: 'Fun', cleanWord: 'fun', type: 'cvc', letters: ['f', 'u', 'n'] },
          { text: 'with', cleanWord: 'with', type: 'cvc', letters: ['w', 'i', 'th'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'moth!', cleanWord: 'moth', type: 'cvc', letters: ['m', 'o', 'th'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Learn consonant digraphs (sh, ch, th): two letters that team up to make ONE brand-new sound!',
      soundTip: 'Notice sh, ch, and th each sit in a single wooden tile and a single Sound Box because they make one sound.',
      howToHelp: 'Ask her: "How many sounds do you hear in fish?" (3 sounds: /f/ /ɪ/ /ʃ/, even though there are 4 letters!)',
    },
  },
  // ========== UNIT 6: MAGIC E (a_e, i_e) ==========
  {
    id: 'unit-6',
    number: 6,
    title: 'Cake by the Lake',
    subtitle: 'Magic Silent E',
    storyHook: 'Who hopped over to see the cake?',
    talkQuestion: 'What kind of cake would you bake for a lakeside picnic?',
    focusBadge: 'Magic E',
    levelTag: 'Magic E',
    mascot: 'cake',
    stickerId: 'sticker-cake',
    stickerName: 'Berry Cake',
    phonemes: [
      { letter: 'a_e', soundKey: 'a_long', ipa: '/eɪ/', isVowel: true, isContinuous: true },
      { letter: 'i_e', soundKey: 'i_long', ipa: '/aɪ/', isVowel: true, isContinuous: true },
      { letter: 'k', ipa: '/k/' },
      { letter: 'l', ipa: '/l/', isContinuous: true },
      { letter: 'b', ipa: '/b/' },
      { letter: 'n', ipa: '/n/', isContinuous: true },
    ],
    words: [
      { word: 'cake', letters: ['c', 'a', 'k', 'e'], soundKeys: ['c', 'a_long', 'k', 'silent'], illustration: 'cake' },
      { word: 'bake', letters: ['b', 'a', 'k', 'e'], soundKeys: ['b', 'a_long', 'k', 'silent'], illustration: 'bake' },
      { word: 'lake', letters: ['l', 'a', 'k', 'e'], soundKeys: ['l', 'a_long', 'k', 'silent'], illustration: 'lake' },
      { word: 'bike', letters: ['b', 'i', 'k', 'e'], soundKeys: ['b', 'i_long', 'k', 'silent'], illustration: 'bike' },
      { word: 'kite', letters: ['k', 'i', 't', 'e'], soundKeys: ['k', 'i_long', 't', 'silent'], illustration: 'kite' },
      { word: 'line', letters: ['l', 'i', 'n', 'e'], soundKeys: ['l', 'i_long', 'n', 'silent'], illustration: 'line' },
    ],
    heartWords: [
      { word: 'my', parts: [{ text: 'm' }, { text: 'y', isHeart: true }] },
      { word: 'by', parts: [{ text: 'b' }, { text: 'y', isHeart: true }] },
      { word: 'to', parts: [{ text: 't' }, { text: 'o', isHeart: true }] },
      { word: 'we', parts: [{ text: 'w' }, { text: 'e', isHeart: true }] },
    ],
    story: [
      {
        id: 'u6_p1',
        scene: 'u6_p1',
        sentence: 'We ride a bike to the lake.',
        tokens: [
          { text: 'We', cleanWord: 'we', type: 'heart' },
          { text: 'ride', cleanWord: 'ride', type: 'cvc', letters: ['r', 'i', 'd', 'e'], soundKeys: ['r', 'i_long', 'd', 'silent'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'bike', cleanWord: 'bike', type: 'cvc', letters: ['b', 'i', 'k', 'e'], soundKeys: ['b', 'i_long', 'k', 'silent'] },
          { text: 'to', cleanWord: 'to', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'lake.', cleanWord: 'lake', type: 'cvc', letters: ['l', 'a', 'k', 'e'], soundKeys: ['l', 'a_long', 'k', 'silent'] },
        ],
      },
      {
        id: 'u6_p2',
        scene: 'u6_p2',
        sentence: 'My red kite is on a line!',
        tokens: [
          { text: 'My', cleanWord: 'my', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'kite', cleanWord: 'kite', type: 'cvc', letters: ['k', 'i', 't', 'e'], soundKeys: ['k', 'i_long', 't', 'silent'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'line!', cleanWord: 'line', type: 'cvc', letters: ['l', 'i', 'n', 'e'], soundKeys: ['l', 'i_long', 'n', 'silent'] },
        ],
      },
      {
        id: 'u6_p3',
        scene: 'u6_p3',
        sentence: 'Mom can bake a big cake.',
        tokens: [
          { text: 'Mom', cleanWord: 'mom', type: 'cvc', letters: ['m', 'o', 'm'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'bake', cleanWord: 'bake', type: 'cvc', letters: ['b', 'a', 'k', 'e'], soundKeys: ['b', 'a_long', 'k', 'silent'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'cake.', cleanWord: 'cake', type: 'cvc', letters: ['c', 'a', 'k', 'e'], soundKeys: ['c', 'a_long', 'k', 'silent'] },
        ],
      },
      {
        id: 'u6_p4',
        scene: 'u6_p4',
        sentence: 'Take the cake by the lake!',
        tokens: [
          { text: 'Take', cleanWord: 'take', type: 'cvc', letters: ['t', 'a', 'k', 'e'], soundKeys: ['t', 'a_long', 'k', 'silent'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'cake', cleanWord: 'cake', type: 'cvc', letters: ['c', 'a', 'k', 'e'], soundKeys: ['c', 'a_long', 'k', 'silent'] },
          { text: 'by', cleanWord: 'by', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'lake!', cleanWord: 'lake', type: 'cvc', letters: ['l', 'a', 'k', 'e'], soundKeys: ['l', 'a_long', 'k', 'silent'] },
        ],
      },
      {
        id: 'u6_p5',
        scene: 'u6_p5',
        sentence: 'A frog came to the cake!',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'frog', cleanWord: 'frog', type: 'cvc', letters: ['f', 'r', 'o', 'g'] },
          { text: 'came', cleanWord: 'came', type: 'cvc', letters: ['c', 'a', 'm', 'e'], soundKeys: ['c', 'a_long', 'm', 'silent'] },
          { text: 'to', cleanWord: 'to', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'cake!', cleanWord: 'cake', type: 'cvc', letters: ['c', 'a', 'k', 'e'], soundKeys: ['c', 'a_long', 'k', 'silent'] },
        ],
      },
      {
        id: 'u6_p6',
        scene: 'u6_p6',
        sentence: 'We like cake by the lake!',
        tokens: [
          { text: 'We', cleanWord: 'we', type: 'heart' },
          { text: 'like', cleanWord: 'like', type: 'cvc', letters: ['l', 'i', 'k', 'e'], soundKeys: ['l', 'i_long', 'k', 'silent'] },
          { text: 'cake', cleanWord: 'cake', type: 'cvc', letters: ['c', 'a', 'k', 'e'], soundKeys: ['c', 'a_long', 'k', 'silent'] },
          { text: 'by', cleanWord: 'by', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'lake!', cleanWord: 'lake', type: 'cvc', letters: ['l', 'a', 'k', 'e'], soundKeys: ['l', 'a_long', 'k', 'silent'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Discover Magic E (VCe): silent e at the end makes the vowel say its long name (a → /eɪ/, i → /aɪ/)!',
      soundTip: 'The final e is completely silent — it gives all its magic power to the vowel before it (cap → cape, kit → kite).',
      howToHelp: 'Compare kit vs. kite out loud so she hears how Magic E transforms the middle vowel!',
    },
  },
  // ========== UNIT 7: VOWEL TEAMS (ee, oo) ==========
  {
    id: 'unit-7',
    number: 7,
    title: 'Bee in the Tree',
    subtitle: 'ee · oo Vowel Teams',
    storyHook: 'Where does Bee fly before bedtime?',
    talkQuestion: 'Which animal at the zoo would Bee like to say hello to?',
    focusBadge: 'ee · oo',
    levelTag: 'Vowels',
    mascot: 'bee',
    stickerId: 'sticker-bee',
    stickerName: 'Honey Bee',
    phonemes: [
      { letter: 'ee', ipa: '/iː/', isVowel: true, isContinuous: true },
      { letter: 'oo', ipa: '/uː/', isVowel: true, isContinuous: true },
      { letter: 'b', ipa: '/b/' },
      { letter: 'z', ipa: '/z/', isContinuous: true },
      { letter: 'm', ipa: '/m/', isContinuous: true },
      { letter: 's', ipa: '/s/', isContinuous: true },
    ],
    words: [
      { word: 'bee', letters: ['b', 'ee'], illustration: 'bee' },
      { word: 'tree', letters: ['t', 'r', 'ee'], illustration: 'tree' },
      { word: 'seed', letters: ['s', 'ee', 'd'], illustration: 'seed' },
      { word: 'moon', letters: ['m', 'oo', 'n'], illustration: 'moon' },
      { word: 'boot', letters: ['b', 'oo', 't'], illustration: 'boot' },
      { word: 'zoo', letters: ['z', 'oo'], illustration: 'zoo' },
    ],
    heartWords: [
      { word: 'look', parts: [{ text: 'l' }, { text: 'oo', isHeart: true }, { text: 'k' }] },
      { word: 'you', parts: [{ text: 'y' }, { text: 'ou', isHeart: true }] },
      { word: 'to', parts: [{ text: 't' }, { text: 'o', isHeart: true }] },
      { word: 'the', parts: [{ text: 'th' }, { text: 'e', isHeart: true }] },
    ],
    story: [
      {
        id: 'u7_p1',
        scene: 'u7_p1',
        sentence: 'Look up! A bee is in the tree.',
        tokens: [
          { text: 'Look', cleanWord: 'look', type: 'heart' },
          { text: 'up!', cleanWord: 'up', type: 'cvc', letters: ['u', 'p'] },
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'bee', cleanWord: 'bee', type: 'cvc', letters: ['b', 'ee'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'tree.', cleanWord: 'tree', type: 'cvc', letters: ['t', 'r', 'ee'] },
        ],
      },
      {
        id: 'u7_p2',
        scene: 'u7_p2',
        sentence: 'The bee can see a big seed.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'bee', cleanWord: 'bee', type: 'cvc', letters: ['b', 'ee'] },
          { text: 'can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'see', cleanWord: 'see', type: 'cvc', letters: ['s', 'ee'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'seed.', cleanWord: 'seed', type: 'cvc', letters: ['s', 'ee', 'd'] },
        ],
      },
      {
        id: 'u7_p3',
        scene: 'u7_p3',
        sentence: 'Zoom! The bee sat on a boot!',
        tokens: [
          { text: 'Zoom!', cleanWord: 'zoom', type: 'cvc', letters: ['z', 'oo', 'm'] },
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'bee', cleanWord: 'bee', type: 'cvc', letters: ['b', 'ee'] },
          { text: 'sat', cleanWord: 'sat', type: 'cvc', letters: ['s', 'a', 't'] },
          { text: 'on', cleanWord: 'on', type: 'cvc', letters: ['o', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'boot!', cleanWord: 'boot', type: 'cvc', letters: ['b', 'oo', 't'] },
        ],
      },
      {
        id: 'u7_p4',
        scene: 'u7_p4',
        sentence: 'Can you see the zoo, bee?',
        tokens: [
          { text: 'Can', cleanWord: 'can', type: 'cvc', letters: ['c', 'a', 'n'] },
          { text: 'you', cleanWord: 'you', type: 'heart' },
          { text: 'see', cleanWord: 'see', type: 'cvc', letters: ['s', 'ee'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'zoo,', cleanWord: 'zoo', type: 'cvc', letters: ['z', 'oo'] },
          { text: 'bee?', cleanWord: 'bee', type: 'cvc', letters: ['b', 'ee'] },
        ],
      },
      {
        id: 'u7_p5',
        scene: 'u7_p5',
        sentence: 'Soon the big moon is up.',
        tokens: [
          { text: 'Soon', cleanWord: 'soon', type: 'cvc', letters: ['s', 'oo', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'moon', cleanWord: 'moon', type: 'cvc', letters: ['m', 'oo', 'n'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'up.', cleanWord: 'up', type: 'cvc', letters: ['u', 'p'] },
        ],
      },
      {
        id: 'u7_p6',
        scene: 'u7_p6',
        sentence: 'Sleep, bee, sleep in the tree!',
        tokens: [
          { text: 'Sleep,', cleanWord: 'sleep', type: 'cvc', letters: ['s', 'l', 'ee', 'p'] },
          { text: 'bee,', cleanWord: 'bee', type: 'cvc', letters: ['b', 'ee'] },
          { text: 'sleep', cleanWord: 'sleep', type: 'cvc', letters: ['s', 'l', 'ee', 'p'] },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'tree!', cleanWord: 'tree', type: 'cvc', letters: ['t', 'r', 'ee'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Master vowel teams ee (/iː/) and oo (/uː/) — two vowels teaming up in one sound tile!',
      soundTip: 'ee always says a bright long /iː/ (bee, tree, seed). Long oo says /uː/ (moon, zoo, boot).',
      howToHelp: 'Remind her that ee and oo stay together as one team in Sound Boxes!',
    },
  },
  // ========== UNIT 8: R-CONTROLLED VOWELS (ar, or) ==========
  {
    id: 'unit-8',
    number: 8,
    title: 'Star at the Farm',
    subtitle: 'ar · or Bossy R',
    storyHook: 'What shines bright above the red barn?',
    talkQuestion: 'Which animal at the farm would you feed first?',
    focusBadge: 'ar · or',
    levelTag: 'R-Vowel',
    mascot: 'farm',
    stickerId: 'sticker-farm',
    stickerName: 'Golden Star',
    phonemes: [
      { letter: 'ar', ipa: '/ɑr/', isVowel: true, isContinuous: true },
      { letter: 'or', ipa: '/ɔr/', isVowel: true, isContinuous: true },
      { letter: 'c', ipa: '/k/' },
      { letter: 'f', ipa: '/f/', isContinuous: true },
      { letter: 'b', ipa: '/b/' },
      { letter: 'n', ipa: '/n/', isContinuous: true },
    ],
    words: [
      { word: 'car', letters: ['c', 'ar'], illustration: 'car' },
      { word: 'star', letters: ['s', 't', 'ar'], illustration: 'star' },
      { word: 'farm', letters: ['f', 'ar', 'm'], illustration: 'farm' },
      { word: 'barn', letters: ['b', 'ar', 'n'], illustration: 'barn' },
      { word: 'corn', letters: ['c', 'or', 'n'], illustration: 'corn' },
      { word: 'fork', letters: ['f', 'or', 'k'], illustration: 'fork' },
    ],
    heartWords: [
      { word: 'go', parts: [{ text: 'g' }, { text: 'o', isHeart: true }] },
      { word: 'we', parts: [{ text: 'w' }, { text: 'e', isHeart: true }] },
      { word: 'are', parts: [{ text: 'ar' }, { text: 'e', isHeart: true }] },
      { word: 'eat', parts: [{ text: 'ea', isHeart: true }, { text: 't' }] },
    ],
    story: [
      {
        id: 'u8_p1',
        scene: 'u8_p1',
        sentence: 'We go in a red car to the farm.',
        tokens: [
          { text: 'We', cleanWord: 'we', type: 'heart' },
          { text: 'go', cleanWord: 'go', type: 'heart' },
          { text: 'in', cleanWord: 'in', type: 'cvc', letters: ['i', 'n'] },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'car', cleanWord: 'car', type: 'cvc', letters: ['c', 'ar'] },
          { text: 'to', cleanWord: 'to', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'farm.', cleanWord: 'farm', type: 'cvc', letters: ['f', 'ar', 'm'] },
        ],
      },
      {
        id: 'u8_p2',
        scene: 'u8_p2',
        sentence: 'Look at the big red barn!',
        tokens: [
          { text: 'Look', cleanWord: 'look', type: 'heart' },
          { text: 'at', cleanWord: 'at', type: 'cvc', letters: ['a', 't'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'red', cleanWord: 'red', type: 'cvc', letters: ['r', 'e', 'd'] },
          { text: 'barn!', cleanWord: 'barn', type: 'cvc', letters: ['b', 'ar', 'n'] },
        ],
      },
      {
        id: 'u8_p3',
        scene: 'u8_p3',
        sentence: 'The pig and dog eat corn.',
        tokens: [
          { text: 'The', cleanWord: 'the', type: 'heart' },
          { text: 'pig', cleanWord: 'pig', type: 'cvc', letters: ['p', 'i', 'g'] },
          { text: 'and', cleanWord: 'and', type: 'cvc', letters: ['a', 'n', 'd'] },
          { text: 'dog', cleanWord: 'dog', type: 'cvc', letters: ['d', 'o', 'g'] },
          { text: 'eat', cleanWord: 'eat', type: 'heart' },
          { text: 'corn.', cleanWord: 'corn', type: 'cvc', letters: ['c', 'or', 'n'] },
        ],
      },
      {
        id: 'u8_p4',
        scene: 'u8_p4',
        sentence: 'A cat has a fork by the barn.',
        tokens: [
          { text: 'A', cleanWord: 'a', type: 'heart' },
          { text: 'cat', cleanWord: 'cat', type: 'cvc', letters: ['c', 'a', 't'] },
          { text: 'has', cleanWord: 'has', type: 'heart' },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'fork', cleanWord: 'fork', type: 'cvc', letters: ['f', 'or', 'k'] },
          { text: 'by', cleanWord: 'by', type: 'heart' },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'barn.', cleanWord: 'barn', type: 'cvc', letters: ['b', 'ar', 'n'] },
        ],
      },
      {
        id: 'u8_p5',
        scene: 'u8_p5',
        sentence: 'It is dark! Look at the big star!',
        tokens: [
          { text: 'It', cleanWord: 'it', type: 'cvc', letters: ['i', 't'] },
          { text: 'is', cleanWord: 'is', type: 'heart' },
          { text: 'dark!', cleanWord: 'dark', type: 'cvc', letters: ['d', 'ar', 'k'] },
          { text: 'Look', cleanWord: 'look', type: 'heart' },
          { text: 'at', cleanWord: 'at', type: 'cvc', letters: ['a', 't'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'big', cleanWord: 'big', type: 'cvc', letters: ['b', 'i', 'g'] },
          { text: 'star!', cleanWord: 'star', type: 'cvc', letters: ['s', 't', 'ar'] },
        ],
      },
      {
        id: 'u8_p6',
        scene: 'u8_p6',
        sentence: 'We are at the farm under a star!',
        tokens: [
          { text: 'We', cleanWord: 'we', type: 'heart' },
          { text: 'are', cleanWord: 'are', type: 'heart' },
          { text: 'at', cleanWord: 'at', type: 'cvc', letters: ['a', 't'] },
          { text: 'the', cleanWord: 'the', type: 'heart' },
          { text: 'farm', cleanWord: 'farm', type: 'cvc', letters: ['f', 'ar', 'm'] },
          { text: 'under', cleanWord: 'under', type: 'heart' },
          { text: 'a', cleanWord: 'a', type: 'heart' },
          { text: 'star!', cleanWord: 'star', type: 'cvc', letters: ['s', 't', 'ar'] },
        ],
      },
    ],
    parentGuide: {
      goal: 'Master "Bossy R" vowels (ar as in car/star, or as in corn/fork)!',
      soundTip: 'When r follows a or o, the r changes the vowel sound into one blended sound: /ɑr/ and /ɔr/.',
      howToHelp: 'Celebrate! Finishing Unit 8 means she has covered an entire Kindergarten–Grade 1 phonics foundation!',
    },
  },
];
