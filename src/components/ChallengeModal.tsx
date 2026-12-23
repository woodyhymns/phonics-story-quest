import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Volume2, Sparkles, CheckCircle2, Layers, BookOpenCheck, Music2, RotateCcw } from 'lucide-react';
import { deterministicShuffle } from '../data/phonicsHelpers';
import {
  playWord,
  playChallengePrompt,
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
  { id: 'c9', before: 'Earth is a blue round world with white', after: '.', answer: 'clouds', choices: ['clouds', 'boots', 'lamps'] },
  { id: 'c10', before: 'Bright koi swim in the calm', after: '.', answer: 'pond', choices: ['pond', 'path', 'plum'] },
  { id: 'c11', before: 'Stars light up the wide night', after: '!', answer: 'sky', choices: ['sky', 'sea', 'soil'] },
  { id: 'c12', before: 'A giant panda sits on a', after: 'to eat bamboo.', answer: 'rock', choices: ['rock', 'reef', 'ring'] },
];

interface RhymeItem {
  target: string;
  answer: string;
  choices: [string, string, string];
}

// Vary the answer position and include rhymes with different spellings.
const RHYME_ITEMS: RhymeItem[] = [
  { target: 'cake', answer: 'lake', choices: ['lake', 'frog', 'sun'] },
  { target: 'pig', answer: 'big', choices: ['pit', 'big', 'hat'] },
  { target: 'boat', answer: 'coat', choices: ['boy', 'car', 'coat'] },
  { target: 'ship', answer: 'chip', choices: ['fish', 'chip', 'shop'] },
  { target: 'sun', answer: 'run', choices: ['run', 'sit', 'moon'] },
  { target: 'bee', answer: 'tree', choices: ['toy', 'boot', 'tree'] },
  { target: 'town', answer: 'down', choices: ['down', 'toad', 'sky'] },
  { target: 'wing', answer: 'ring', choices: ['win', 'ring', 'road'] },
  { target: 'play', answer: 'day', choices: ['day', 'plum', 'rain'] },
  { target: 'kite', answer: 'light', choices: ['kind', 'tree', 'light'] },
];

const GAMES = [
  { id: 'sort', label: 'Word Sort', Icon: Layers, active: 'bg-[#B55334]' },
  { id: 'cloze', label: 'Missing Word', Icon: BookOpenCheck, active: 'bg-[#416F90]' },
  { id: 'rhyme', label: 'Rhyme Match', Icon: Music2, active: 'bg-[#785792]' },
] as const;
type Game = (typeof GAMES)[number]['id'];

export const ChallengeModal: React.FC<Props> = ({ onClose }) => {
  const [game, setGame] = useState<Game>('sort');

  // Word Sort state
  const [deckIdx, setDeckIdx] = useState(0);
  const [sortIdx, setSortIdx] = useState(0);
  const [leftBucket, setLeftBucket] = useState<string[]>([]);
  const [rightBucket, setRightBucket] = useState<string[]>([]);
  const [wrongBucket, setWrongBucket] = useState<'left' | 'right' | null>(null);

  // Save each result immediately so leaving during the celebration cannot
  // lose an answer or strand a disabled round when the child returns.
  const [completed, setCompleted] = useState({ cloze: 0, rhyme: 0 });
  const [solved, setSolved] = useState(false);
  const [wrongWord, setWrongWord] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const turnRef = useRef(0);

  const cancelTurn = useCallback(() => {
    turnRef.current += 1;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    stopCurrentSpeech();
  }, []);

  useEffect(() => cancelTurn, [cancelTurn]);

  const scheduleFeedback = (fn: () => void, ms: number) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      fn();
    }, ms);
  };

  const previewWord = (word: string) => {
    cancelTurn();
    setWrongBucket(null);
    setWrongWord(null);
    void playWord(word);
  };

  const playAnswer = (word: string, last: boolean, advance?: () => void) => {
    const turn = turnRef.current;
    // A stalled media request must not lock the word buttons indefinitely.
    if (advance) scheduleFeedback(() => {
      cancelTurn();
      advance();
    }, 6500);
    void playWord(word).then(() => {
      // The shared player also resolves its promise when interrupted.
      if (turn !== turnRef.current) return;
      if (last) playFanfareSfx();
      else playSuccessSfx();
      if (advance) scheduleFeedback(advance, 950);
    });
  };

  const switchGame = (next: Game) => {
    if (next === game) return;
    cancelTurn();
    setWrongBucket(null);
    setWrongWord(null);
    setSolved(false);
    setGame(next);
  };

  const deck = SORT_DECKS[deckIdx];
  const shuffledSortItems = deterministicShuffle(deck.items, `sort:${deck.id}`);
  const sortDone = sortIdx >= shuffledSortItems.length;
  const currentSortItem = !sortDone ? shuffledSortItems[sortIdx] : null;

  const resetSort = (nextDeckIdx = deckIdx) => {
    cancelTurn();
    setDeckIdx(nextDeckIdx);
    setSortIdx(0);
    setLeftBucket([]);
    setRightBucket([]);
    setWrongBucket(null);
  };

  const handleSortPick = (bucket: 'left' | 'right') => {
    if (!currentSortItem) return;
    cancelTurn();
    if (bucket === currentSortItem.bucket) {
      if (bucket === 'left') setLeftBucket((prev) => [...prev, currentSortItem.word]);
      else setRightBucket((prev) => [...prev, currentSortItem.word]);
      setWrongBucket(null);
      const next = sortIdx + 1;
      setSortIdx(next);
      playAnswer(currentSortItem.word, next === shuffledSortItems.length);
    } else {
      playGentleTryAgainSfx();
      setWrongBucket(bucket);
      scheduleFeedback(() => setWrongBucket(null), 420);
    }
  };

  const rounds = game === 'rhyme' ? RHYME_ITEMS : CLOZE_ITEMS;
  const roundIndex = game === 'sort' ? 0 : completed[game] - Number(solved);
  const rawRound = rounds[roundIndex];
  const round = rawRound
    ? {
        ...rawRound,
        choices: deterministicShuffle(
          rawRound.choices,
          `${game}:${'id' in rawRound ? rawRound.id : rawRound.target}`
        ),
      }
    : undefined;

  const handlePick = (word: string) => {
    if (game === 'sort' || !round || solved) return;
    cancelTurn();
    if (word !== round.answer) {
      playGentleTryAgainSfx();
      setWrongWord(word);
      scheduleFeedback(() => setWrongWord(null), 650);
      return;
    }
    setWrongWord(null);
    setSolved(true);
    setCompleted((prev) => ({ ...prev, [game]: roundIndex + 1 }));
    playAnswer(word, roundIndex + 1 === rounds.length, () => setSolved(false));
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="challenge-title"
        className="storybook-card rounded-[2.25rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-3 sm:p-6 animate-pop flex flex-col gap-3 sm:gap-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#9B82B8]">
            <Sparkles className="w-6 h-6 text-[#E6A93B]" />
            <div>
              <h3 id="challenge-title" className="text-lg sm:text-2xl font-display font-bold text-[#3D322A]">
                1st Grade Challenge
              </h3>
              <p className="hidden sm:block text-xs font-semibold text-[#78695D]">
                Sort, read and rhyme.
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

        {/* Each game keeps its own progress. */}
        <div role="group" aria-label="Choose a game" className="grid grid-cols-3 gap-1 bg-[#FAF5EC] p-1 rounded-2xl border border-[#EAE0D0]">
          {GAMES.map(({ id, label, Icon, active }) => (
            <button
              key={id}
              aria-pressed={game === id}
              onClick={() => switchGame(id)}
              className={`min-w-0 min-h-12 px-1 py-2 rounded-xl font-display font-bold text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer transition-colors ${
                game === id ? `${active} text-white shadow-xs` : 'text-[#6E6054] hover:bg-[#F3ECE0]'
              }`}
            >
              <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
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
                  onClick={() => previewWord(currentSortItem.word)}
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
          <div className="space-y-3">
            {round ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="shrink-0 text-sm text-[#6E6054] font-display font-bold">
                    {game === 'rhyme' ? 'Pair' : 'Sentence'} {roundIndex + 1} / {rounds.length}
                  </span>
                  <div className="flex flex-1 gap-1" aria-hidden="true">
                    {rounds.map((_, i) => (
                      <span
                        key={i}
                        className={`flex-1 h-2 rounded-full ${
                          i < completed[game] ? 'bg-[#6B9B7B]' : i === roundIndex ? 'bg-[#E6A93B]' : 'bg-[#EAE0D0]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div
                  aria-live="polite"
                  aria-atomic="true"
                  className="bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] p-3 sm:p-5 text-center space-y-2"
                >
                  {'target' in round ? (
                    <>
                      <p className="text-sm sm:text-base font-display font-semibold text-[#6E6054]">
                        Which word rhymes? Listen for the same ending sound.
                      </p>
                      <button
                        disabled={solved}
                        aria-label={`Listen to ${round.target}`}
                        onClick={() => previewWord(round.target)}
                        className="inline-flex items-center justify-center gap-3 rounded-2xl px-4 py-2 bg-[#FFFDF9] border-2 border-[#DED2E9] cursor-pointer"
                      >
                        <span className="font-literacy font-bold text-3xl sm:text-4xl text-[#3D322A]">{round.target}</span>
                        <span className="flex items-center gap-1 text-[#735285] font-display font-bold text-sm">
                          <Volume2 className="w-5 h-5" /> Listen
                        </span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <p className="text-sm font-display font-semibold text-[#6E6054]">
                          Tap the word that makes sense!
                        </p>
                        <button
                          type="button"
                          disabled={solved}
                          onClick={() => {
                            cancelTurn();
                            void playChallengePrompt(
                              round.id,
                              `${round.before} blank ${round.after}`
                            );
                          }}
                          className="wood-btn inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EBF3F8] hover:bg-[#DCEAF4] border border-[#C7DCEB] text-[#446D8A] font-display font-bold text-xs cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Listen
                        </button>
                      </div>
                      <p className="font-literacy font-bold text-xl sm:text-3xl text-[#3D322A] leading-relaxed">
                        {round.before}{' '}
                        <span className={`inline-block px-3 py-0.5 rounded-xl border-2 ${
                          solved
                            ? 'bg-[#467556] border-[#467556] text-white animate-pop'
                            : 'bg-[#FFFDF9] border-dashed border-[#D97757] text-[#B55334]'
                        }`}>
                          {solved ? round.answer : '_____'}
                        </span>
                        {/^[.!?,]/.test(round.after) ? '' : ' '}{round.after}
                      </p>
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                  {round.choices.map((word) => (
                    <div key={word} className="min-w-0 flex flex-col items-stretch gap-2">
                      <button
                        disabled={solved}
                        onClick={() => handlePick(word)}
                        className={`wood-btn min-h-14 rounded-2xl font-literacy font-bold text-lg sm:text-3xl border-2 cursor-pointer ${
                          solved && round.answer === word
                            ? 'bg-[#467556] border-[#467556] text-white animate-pop'
                            : wrongWord === word
                            ? 'animate-shake bg-[#F2D5D9] border-[#D87A88] text-[#823B44]'
                            : 'bg-[#F3DFB9] border-[#E0C79B] text-[#4E3B28] hover:-translate-y-0.5'
                        }`}
                      >
                        {word}
                      </button>
                      <button
                        aria-label={`Hear hint: ${word}`}
                        disabled={solved}
                        onClick={() => previewWord(word)}
                        className="min-h-11 rounded-xl flex items-center justify-center gap-1 text-[#385F78] hover:bg-[#DFEBF1] bg-[#EEF5F8] font-display font-semibold text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
                      >
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                        <span className="hidden sm:inline">Hear Hint</span>
                      </button>
                    </div>
                  ))}
                </div>
                <div role="status" className="min-h-6 flex justify-center items-center gap-2 font-display font-semibold text-sm sm:text-base text-center">
                  {solved ? (
                    <span className="inline-flex items-center gap-2 text-[#3D664B]">
                      <CheckCircle2 className="w-5 h-5" />
                      {'target' in round ? `${round.target} and ${round.answer} rhyme!` : 'You got it!'}
                    </span>
                  ) : wrongWord ? (
                    <span className="text-[#923C40]">Listen and try again.</span>
                  ) : (
                    <span className="text-[#6E6054]">Tap a speaker, then pick a word.</span>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-[#F2F8F4] rounded-3xl border-2 border-[#BBD6C4] p-6 text-center space-y-3 animate-pop">
                <div role="status" className="flex items-center justify-center gap-2 text-[#4C7A5C] font-display font-bold text-2xl">
                  <CheckCircle2 className="w-7 h-7" />
                  {game === 'rhyme' ? `You matched all ${rounds.length} pairs!` : 'Super Reader! All sentences complete!'}
                </div>
                <button
                  onClick={() => {
                    cancelTurn();
                    setCompleted((prev) => ({ ...prev, [game]: 0 }));
                  }}
                  className="wood-btn px-6 py-2.5 rounded-2xl bg-[#416F90] text-white font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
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
