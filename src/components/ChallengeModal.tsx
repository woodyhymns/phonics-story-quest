import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Volume2, Sparkles, CheckCircle2, Layers, BookOpenCheck, RotateCcw } from 'lucide-react';
import {
  playWord,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
  playFanfareSfx,
  stopCurrentSpeech,
} from '../utils/audio';

interface Props {
  onClose: () => void;
}

interface SortDeck {
  id: string;
  title: string;
  leftLabel: string;
  rightLabel: string;
  items: { word: string; bucket: 'left' | 'right' }[];
}

const SORT_DECKS: SortDeck[] = [
  {
    id: 'short-a-vs-ae',
    title: 'Short a vs Magic a_e',
    leftLabel: 'Short a (cat)',
    rightLabel: 'Long a_e (cake)',
    items: [
      { word: 'cat', bucket: 'left' },
      { word: 'cake', bucket: 'right' },
      { word: 'hat', bucket: 'left' },
      { word: 'lake', bucket: 'right' },
      { word: 'mat', bucket: 'left' },
      { word: 'bake', bucket: 'right' },
      { word: 'rat', bucket: 'left' },
      { word: 'make', bucket: 'right' },
    ],
  },
  {
    id: 'short-i-vs-ie',
    title: 'Short i vs Magic i_e',
    leftLabel: 'Short i (pig)',
    rightLabel: 'Long i_e (bike)',
    items: [
      { word: 'pig', bucket: 'left' },
      { word: 'bike', bucket: 'right' },
      { word: 'sit', bucket: 'left' },
      { word: 'kite', bucket: 'right' },
      { word: 'dig', bucket: 'left' },
      { word: 'line', bucket: 'right' },
      { word: 'big', bucket: 'left' },
      { word: 'ride', bucket: 'right' },
    ],
  },
  {
    id: 'ee-vs-oo',
    title: 'Vowel Teams: ee vs oo',
    leftLabel: 'ee (bee)',
    rightLabel: 'oo (moon)',
    items: [
      { word: 'bee', bucket: 'left' },
      { word: 'moon', bucket: 'right' },
      { word: 'tree', bucket: 'left' },
      { word: 'boot', bucket: 'right' },
      { word: 'seed', bucket: 'left' },
      { word: 'zoo', bucket: 'right' },
      { word: 'sleep', bucket: 'left' },
      { word: 'zoom', bucket: 'right' },
    ],
  },
  {
    id: 'ai-ay-vs-oa-ow',
    title: 'Long a (ai/ay) vs Long o (oa/ow)',
    leftLabel: 'ai / ay (rain)',
    rightLabel: 'oa / ow (boat)',
    items: [
      { word: 'rain', bucket: 'left' },
      { word: 'boat', bucket: 'right' },
      { word: 'play', bucket: 'left' },
      { word: 'toad', bucket: 'right' },
      { word: 'trail', bucket: 'left' },
      { word: 'snow', bucket: 'right' },
      { word: 'snail', bucket: 'left' },
      { word: 'grow', bucket: 'right' },
    ],
  },
  {
    id: 'oi-oy-vs-ou-ow',
    title: 'Diphthongs: oi/oy vs ou/ow',
    leftLabel: 'oi / oy (joy)',
    rightLabel: 'ou / ow (cloud)',
    items: [
      { word: 'joy', bucket: 'left' },
      { word: 'cloud', bucket: 'right' },
      { word: 'coin', bucket: 'left' },
      { word: 'loud', bucket: 'right' },
      { word: 'boy', bucket: 'left' },
      { word: 'round', bucket: 'right' },
      { word: 'soil', bucket: 'left' },
      { word: 'town', bucket: 'right' },
    ],
  },
];

interface ClozeItem {
  id: string;
  before: string;
  after: string;
  answer: string;
  choices: string[];
}

const CLOZE_ITEMS: ClozeItem[] = [
  { id: 'c1', before: 'We ride a', after: 'to the lake.', answer: 'bike', choices: ['bike', 'bake', 'big'] },
  { id: 'c2', before: 'The fish and the moth can', after: '!', answer: 'chat', choices: ['chip', 'chat', 'cat'] },
  { id: 'c3', before: 'A green frog can', after: 'into the pond.', answer: 'plop', choices: ['plop', 'plum', 'stop'] },
  { id: 'c4', before: 'It is dark! Look at the big', after: '!', answer: 'star', choices: ['car', 'barn', 'star'] },
  { id: 'c5', before: 'A little bee sleeps in the tall', after: '.', answer: 'tree', choices: ['tree', 'seed', 'bee'] },
  { id: 'c6', before: 'The pig and dog eat sweet', after: '.', answer: 'corn', choices: ['fork', 'corn', 'barn'] },
  { id: 'c7', before: 'A snail can come out in the', after: '.', answer: 'rain', choices: ['rain', 'road', 'ring'] },
  { id: 'c8', before: 'A toad digs down under the soft', after: '.', answer: 'snow', choices: ['snow', 'snail', 'star'] },
  { id: 'c9', before: 'Earth is a blue round world with white', after: '.', answer: 'clouds', choices: ['clouds', 'coins', 'claps'] },
  { id: 'c10', before: 'Bright koi swim in the calm', after: '.', answer: 'pond', choices: ['pond', 'path', 'park'] },
  { id: 'c11', before: 'Stars light up the wide night', after: '!', answer: 'sky', choices: ['sky', 'sea', 'soil'] },
  { id: 'c12', before: 'A giant panda sits on a', after: 'to eat bamboo.', answer: 'rock', choices: ['rock', 'reef', 'ring'] },
];

export const ChallengeModal: React.FC<Props> = ({ onClose }) => {
  const [game, setGame] = useState<'sort' | 'cloze'>('sort');

  // Word Sort state
  const [deckIdx, setDeckIdx] = useState(0);
  const [sortIdx, setSortIdx] = useState(0);
  const [leftBucket, setLeftBucket] = useState<string[]>([]);
  const [rightBucket, setRightBucket] = useState<string[]>([]);
  const [wrongBucket, setWrongBucket] = useState<'left' | 'right' | null>(null);

  // Fill-in-the-blank state
  const [clozeIdx, setClozeIdx] = useState(0);
  const [clozeSolved, setClozeSolved] = useState(false);
  const [wrongCloze, setWrongCloze] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      stopCurrentSpeech();
    };
  }, [clearTimers]);

  const deck = SORT_DECKS[deckIdx];
  const sortDone = sortIdx >= deck.items.length;
  const currentSortItem = !sortDone ? deck.items[sortIdx] : null;

  const resetSort = (nextDeckIdx = deckIdx) => {
    clearTimers();
    setDeckIdx(nextDeckIdx);
    setSortIdx(0);
    setLeftBucket([]);
    setRightBucket([]);
    setWrongBucket(null);
  };

  const handleSortPick = (bucket: 'left' | 'right') => {
    if (!currentSortItem) return;
    if (bucket === currentSortItem.bucket) {
      playPopSfx();
      playWord(currentSortItem.word);
      if (bucket === 'left') setLeftBucket((prev) => [...prev, currentSortItem.word]);
      else setRightBucket((prev) => [...prev, currentSortItem.word]);
      setWrongBucket(null);
      const next = sortIdx + 1;
      setSortIdx(next);
      if (next >= deck.items.length) {
        scheduleTimer(() => playFanfareSfx(), 300);
      } else {
        scheduleTimer(() => playSuccessSfx(), 150);
      }
    } else {
      playGentleTryAgainSfx();
      setWrongBucket(bucket);
      scheduleTimer(() => setWrongBucket(null), 420);
    }
  };

  const clozeDone = clozeIdx >= CLOZE_ITEMS.length;
  const currentCloze = !clozeDone ? CLOZE_ITEMS[clozeIdx] : null;

  const handleClozePick = (word: string) => {
    if (!currentCloze || clozeSolved) return;
    if (word === currentCloze.answer) {
      playSuccessSfx();
      playWord(word);
      setClozeSolved(true);
      setWrongCloze(null);
      scheduleTimer(() => {
        const next = clozeIdx + 1;
        setClozeIdx(next);
        setClozeSolved(false);
        if (next >= CLOZE_ITEMS.length) {
          playFanfareSfx();
        }
      }, 1050);
    } else {
      playGentleTryAgainSfx();
      setWrongCloze(word);
      scheduleTimer(() => setWrongCloze(null), 420);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 animate-pop flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#9B82B8]">
            <Sparkles className="w-6 h-6 text-[#E6A93B]" />
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-[#3D322A]">
                1st Grade Challenge
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Sort vowel patterns & complete story sentences
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Game Switcher Tabs */}
        <div className="flex items-center gap-2 bg-[#FAF5EC] p-1.5 rounded-2xl border border-[#EAE0D0] w-fit">
          <button
            onClick={() => {
              clearTimers();
              setGame('sort');
            }}
            className={`px-4 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-all ${
              game === 'sort'
                ? 'bg-[#D97757] text-[#FFFDF9] shadow-xs'
                : 'text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            <Layers className="w-4 h-4" />
            Word Sort
          </button>
          <button
            onClick={() => {
              clearTimers();
              setGame('cloze');
            }}
            className={`px-4 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-all ${
              game === 'cloze'
                ? 'bg-[#6395B8] text-[#FFFDF9] shadow-xs'
                : 'text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            <BookOpenCheck className="w-4 h-4" />
            Missing Word
          </button>
        </div>

        {game === 'sort' ? (
          <div className="space-y-4">
            {/* Deck selector */}
            <div className="flex flex-wrap gap-2">
              {SORT_DECKS.map((d, i) => (
                <button
                  key={d.id}
                  onClick={() => resetSort(i)}
                  className={`px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 cursor-pointer transition-all ${
                    i === deckIdx
                      ? 'bg-[#9B82B8] text-white border-transparent'
                      : 'bg-[#FFFDF9] text-[#6E6054] border-[#EAE0D0]'
                  }`}
                >
                  {d.title}
                </button>
              ))}
            </div>

            {/* Active Word Card to Sort */}
            {currentSortItem ? (
              <div className="bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] p-5 flex flex-col items-center gap-3">
                <span className="text-xs font-display font-bold text-[#9A8B7C]">
                  Which basket does this word belong in? ({sortIdx + 1} / {deck.items.length})
                </span>
                <button
                  onClick={() => playWord(currentSortItem.word)}
                  className="wood-btn px-8 py-3 rounded-3xl bg-[#FFFDF9] border-2 border-[#DFD3C0] font-literacy font-bold text-4xl sm:text-5xl text-[#3D322A] flex items-center gap-3 cursor-pointer"
                >
                  <span>{currentSortItem.word}</span>
                  <Volume2 className="w-6 h-6 text-[#D97757]" />
                </button>
              </div>
            ) : (
              <div className="bg-[#F2F8F4] rounded-3xl border-2 border-[#BBD6C4] p-6 text-center space-y-3 animate-pop">
                <div className="flex items-center justify-center gap-2 text-[#4C7A5C] font-display font-bold text-2xl">
                  <CheckCircle2 className="w-7 h-7" />
                  All words sorted!
                </div>
                <button
                  onClick={() => resetSort((deckIdx + 1) % SORT_DECKS.length)}
                  className="wood-btn px-6 py-2.5 rounded-2xl bg-[#6B9B7B] text-white font-display font-bold text-sm cursor-pointer"
                >
                  Try Next Pattern
                </button>
              </div>
            )}

            {/* Two Sorting Baskets */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <button
                onClick={() => handleSortPick('left')}
                disabled={sortDone}
                className={`rounded-3xl border-3 p-4 min-h-36 flex flex-col items-center gap-3 transition-all cursor-pointer ${
                  wrongBucket === 'left'
                    ? 'animate-shake bg-[#F2D5D9] border-[#D87A88]'
                    : 'bg-[#FFFDF9] border-[#D97757]/50 hover:border-[#D97757]'
                }`}
              >
                <span className="px-3 py-1 rounded-xl bg-[#FDF0EC] text-[#C45E3E] font-display font-bold text-sm sm:text-base">
                  {deck.leftLabel}
                </span>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {leftBucket.map((w) => (
                    <span
                      key={w}
                      className="animate-pop px-3 py-1 rounded-xl bg-[#D97757] text-white font-literacy font-bold text-lg"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </button>

              <button
                onClick={() => handleSortPick('right')}
                disabled={sortDone}
                className={`rounded-3xl border-3 p-4 min-h-36 flex flex-col items-center gap-3 transition-all cursor-pointer ${
                  wrongBucket === 'right'
                    ? 'animate-shake bg-[#F2D5D9] border-[#D87A88]'
                    : 'bg-[#FFFDF9] border-[#6395B8]/50 hover:border-[#6395B8]'
                }`}
              >
                <span className="px-3 py-1 rounded-xl bg-[#EBF3F8] text-[#446D8A] font-display font-bold text-sm sm:text-base">
                  {deck.rightLabel}
                </span>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {rightBucket.map((w) => (
                    <span
                      key={w}
                      className="animate-pop px-3 py-1 rounded-xl bg-[#6395B8] text-white font-literacy font-bold text-lg"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </button>
            </div>
          </div>
        ) : (
          /* Game 2: Fill in the Missing Word */
          <div className="space-y-4">
            {currentCloze ? (
              <div className="bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] p-6 space-y-5 text-center">
                <span className="text-xs font-display font-bold text-[#9A8B7C]">
                  Sentence {clozeIdx + 1} / {CLOZE_ITEMS.length} · Tap the word that makes sense!
                </span>
                <p className="font-literacy font-bold text-2xl sm:text-3xl text-[#3D322A] leading-relaxed">
                  {currentCloze.before}{' '}
                  <span
                    className={`inline-block px-4 py-1 mx-1 rounded-2xl border-2 ${
                      clozeSolved
                        ? 'bg-[#6B9B7B] border-[#598769] text-white animate-pop'
                        : 'bg-[#FFFDF9] border-dashed border-[#D97757] text-[#D97757]'
                    }`}
                  >
                    {clozeSolved ? currentCloze.answer : '_____'}
                  </span>{' '}
                  {currentCloze.after}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {currentCloze.choices.map((word) => (
                    <button
                      key={word}
                      onClick={() => handleClozePick(word)}
                      className={`wood-btn px-6 py-3 rounded-2xl font-literacy font-bold text-2xl sm:text-3xl border-2 cursor-pointer transition-all ${
                        wrongCloze === word
                          ? 'animate-shake bg-[#F2D5D9] border-[#D87A88] text-[#B85A69]'
                          : 'bg-[#F3DFB9] border-[#E0C79B] text-[#4E3B28] hover:-translate-y-0.5'
                      }`}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#F2F8F4] rounded-3xl border-2 border-[#BBD6C4] p-6 text-center space-y-3 animate-pop">
                <div className="flex items-center justify-center gap-2 text-[#4C7A5C] font-display font-bold text-2xl">
                  <CheckCircle2 className="w-7 h-7" />
                  Super Reader! All sentences complete!
                </div>
                <button
                  onClick={() => {
                    setClozeIdx(0);
                    setClozeSolved(false);
                  }}
                  className="wood-btn px-6 py-2.5 rounded-2xl bg-[#6395B8] text-white font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
