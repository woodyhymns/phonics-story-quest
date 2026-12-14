import React, { useState, useEffect } from 'react';
import { ChevronUp, ChevronDown, Volume2, Sparkles, X, CheckCircle2 } from 'lucide-react';
import {
  playPhoneme,
  playWord,
  playBlendSequence,
  playPopSfx,
  playSuccessSfx,
  stopCurrentSpeech,
} from '../utils/audio';

interface Props {
  onClose: () => void;
}

// UFLI-style Montessori Blending Board: flip 3 wooden phoneme stacks to build & blend real words!
const ONSETS = ['s', 'm', 'f', 'c', 'h', 'n', 'p', 'b', 'd', 'l', 'r', 'w'];
const VOWELS = ['a', 'i', 'o', 'u'];
const CODAS = ['t', 'p', 'g', 'n'];

// Words we have studio-recorded audio for!
const REAL_WORDS = new Set([
  'sat', 'mat', 'fat', 'cat', 'hat', 'nap', 'rat', 'ran', 'can',
  'sit', 'pit', 'pig', 'big', 'dig', 'win',
  'dog', 'log', 'hot', 'hop', 'sun', 'run', 'fun', 'bug', 'dug',
]);

export const BlendingBoard: React.FC<Props> = ({ onClose }) => {
  const [c1, setC1] = useState(0); // s
  const [v, setV] = useState(0);   // a
  const [c2, setC2] = useState(0); // t -> "sat"
  const [activeCol, setActiveCol] = useState<number>(-1);
  const [isBlending, setIsBlending] = useState(false);

  const l1 = ONSETS[c1];
  const l2 = VOWELS[v];
  const l3 = CODAS[c2];
  const currentWord = `${l1}${l2}${l3}`;
  const isRealWord = REAL_WORDS.has(currentWord);

  useEffect(() => {
    return () => {
      stopCurrentSpeech();
    };
  }, []);

  const cycle = (
    currentIdx: number,
    setter: React.Dispatch<React.SetStateAction<number>>,
    list: string[],
    delta: number
  ) => {
    playPopSfx();
    const next = (currentIdx + delta + list.length) % list.length;
    setter(next);
    playPhoneme(list[next]);
  };

  const handleBlend = async () => {
    if (isBlending) return;
    setIsBlending(true);
    if (isRealWord) {
      await playBlendSequence([l1, l2, l3], currentWord, (step) => setActiveCol(step));
      playSuccessSfx();
    } else {
      for (let i = 0; i < 3; i++) {
        setActiveCol(i);
        await playPhoneme([l1, l2, l3][i]);
        await new Promise((r) => setTimeout(r, 120));
      }
      setActiveCol(-1);
    }
    setIsBlending(false);
  };

  const stacks = [
    { label: 'Start', letter: l1, isVowel: false, onUp: () => cycle(c1, setC1, ONSETS, -1), onDown: () => cycle(c1, setC1, ONSETS, 1) },
    { label: 'Vowel', letter: l2, isVowel: true, onUp: () => cycle(v, setV, VOWELS, -1), onDown: () => cycle(v, setV, VOWELS, 1) },
    { label: 'End', letter: l3, isVowel: false, onUp: () => cycle(c2, setC2, CODAS, -1), onDown: () => cycle(c2, setC2, CODAS, 1) },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 animate-pop"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#3D322A] font-display">
              Blending Board
            </h3>
            <p className="text-sm font-semibold text-[#8A7B6E]">
              Flip the wooden tiles to make new words and sound them out
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-full bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#6E6054] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Montessori Wooden Flip Stacks */}
        <div className="flex items-center justify-center gap-4 sm:gap-7 my-4">
          {stacks.map((col, idx) => {
            const isActive = activeCol === idx || activeCol === 3;
            return (
              <div key={col.label} className="flex flex-col items-center gap-2.5">
                <button
                  onClick={col.onUp}
                  className="w-14 h-10 rounded-2xl bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#6E6054] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label={`Previous ${col.label}`}
                >
                  <ChevronUp className="w-6 h-6" />
                </button>

                <button
                  onClick={() => {
                    setActiveCol(idx);
                    playPhoneme(col.letter).then(() => setActiveCol(-1));
                  }}
                  className={`wood-btn w-24 h-28 sm:w-28 sm:h-32 rounded-3xl font-literacy font-bold text-6xl sm:text-7xl flex items-center justify-center cursor-pointer transition-transform ${
                    col.isVowel
                      ? 'bg-[#D87A88] text-[#FFFDF9] border-2 border-[#C76876]'
                      : 'bg-[#6395B8] text-[#FFFDF9] border-2 border-[#5283A6]'
                  } ${isActive ? 'scale-108 ring-4 ring-[#E6A93B]' : ''}`}
                >
                  {col.letter}
                </button>

                <button
                  onClick={col.onDown}
                  className="w-14 h-10 rounded-2xl bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#6E6054] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label={`Next ${col.label}`}
                >
                  <ChevronDown className="w-6 h-6" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Status & Blend Action */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FAF5EC] rounded-3xl p-4 border border-[#EAE0D0]">
          <div className="flex items-center gap-2.5">
            {isRealWord ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-[#6B9B7B]" />
                <span className="font-display font-bold text-xl text-[#4C7A5C]">
                  Real word: "{currentWord}"
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-[#C99A4E]" />
                <span className="font-semibold text-[#8A7B6E]">
                  Silly word: "{currentWord}" — flip a tile to find a real word!
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isRealWord && (
              <button
                onClick={() => playWord(currentWord)}
                className="wood-btn px-4 py-2.5 rounded-2xl bg-[#6B9B7B] text-[#FFFDF9] font-display font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
                Word
              </button>
            )}
            <button
              onClick={handleBlend}
              disabled={isBlending}
              className="wood-btn px-6 py-2.5 rounded-2xl bg-[#D97757] text-[#FFFDF9] font-display font-bold text-lg flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
              {isBlending ? 'Blending...' : 'Blend'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
