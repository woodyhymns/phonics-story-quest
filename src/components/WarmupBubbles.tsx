import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Volume2, Sparkles, ArrowRight } from 'lucide-react';
import { PhonicsUnit, PhonemeInfo } from '../data/units';
import {
  playPhoneme,
  playPrompt,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
} from '../utils/audio';

interface Props {
  unit: PhonicsUnit;
  onComplete: () => void;
  onSkip?: () => void;
}

const BUBBLE_COLORS = [
  'bg-[#D87A88] border-[#ECC1C8]',
  'bg-[#6395B8] border-[#B6D0E2]',
  'bg-[#D97757] border-[#F0C2B2]',
  'bg-[#6B9B7B] border-[#BBD6C4]',
  'bg-[#9B82B8] border-[#D3C4E3]',
  'bg-[#E6A93B] border-[#F5DCA8]',
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildShuffledOrders(phonemes: PhonemeInfo[]) {
  const displayBubbles = shuffleArray(phonemes);
  let questionOrder = shuffleArray(phonemes);
  // Guarantee question order is NEVER identical to left-to-right display order!
  if (
    phonemes.length > 1 &&
    questionOrder.every((p, i) => p.letter === displayBubbles[i].letter)
  ) {
    questionOrder = [...questionOrder.slice(1), questionOrder[0]];
  }
  return { displayBubbles, questionOrder };
}

export const WarmupBubbles: React.FC<Props> = ({ unit, onComplete, onSkip }) => {
  const { displayBubbles, questionOrder } = useMemo(
    () => buildShuffledOrders(unit.phonemes),
    [unit.phonemes]
  );

  const [round, setRound] = useState(0);
  const [popped, setPopped] = useState(false);
  const [wrongLetter, setWrongLetter] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const introPlayedRef = useRef(false);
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

  useEffect(() => clearTimers, [clearTimers]);

  const totalRounds = questionOrder.length;
  const target = questionOrder[round];

  const speakTarget = useCallback(() => {
    if (target) {
      playPhoneme(target.soundKey ?? target.letter);
    }
  }, [target]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!introPlayedRef.current) {
        introPlayedRef.current = true;
        await playPrompt('pop_intro', 'Listen to the sound, and pop the bubble!');
        await new Promise((r) => setTimeout(r, 250));
      } else {
        await new Promise((r) => setTimeout(r, 300));
      }
      if (!cancelled) {
        speakTarget();
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [round, speakTarget]);

  const handlePick = (picked: PhonemeInfo) => {
    if (popped) return;
    const targetSound = target.soundKey ?? target.letter;
    const pickedSound = picked.soundKey ?? picked.letter;
    if (picked.letter === target.letter || pickedSound === targetSound) {
      playPopSfx();
      scheduleTimer(() => playSuccessSfx(), 120);
      setPopped(true);
      setWrongLetter(null);
      scheduleTimer(() => {
        if (round + 1 < totalRounds) {
          setRound((r) => r + 1);
          setPopped(false);
          setMisses(0);
        } else {
          onComplete();
        }
      }, 900);
    } else {
      playGentleTryAgainSfx();
      setWrongLetter(picked.letter);
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      scheduleTimer(() => setWrongLetter(null), 450);
      if (nextMisses >= 2) {
        scheduleTimer(() => speakTarget(), 520);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-4xl mx-auto px-4 py-2">
      {/* Header instruction — clean two-row stack on 320px/390px mobile, single-row on tablet */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 storybook-card rounded-3xl px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4">
          <button
            onClick={speakTarget}
            className="wood-btn flex items-center gap-2 bg-[#D97757] text-[#FFFDF9] font-display font-bold text-base sm:text-xl px-4 sm:px-6 py-2 sm:py-3 rounded-2xl cursor-pointer shrink-0"
          >
            <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" />
            Listen
          </button>
          <div className="hidden sm:block">
            <p className="text-[#3D322A] font-display font-bold text-lg sm:text-xl">
              Listen & pop the matching sound
            </p>
            <p className="text-[#8A7B6E] text-sm font-semibold">
              Tap Listen anytime to hear it again
            </p>
          </div>
          <div className="flex sm:hidden items-center gap-1.5 bg-[#FAF5EC] px-3 py-1.5 rounded-2xl border border-[#EAE0D0] whitespace-nowrap shrink-0">
            <Sparkles className="w-4 h-4 text-[#E6A93B] shrink-0" />
            <span className="font-display font-bold text-[#6E6054] text-sm">
              {round + 1} / {totalRounds}
            </span>
          </div>
        </div>
        <div className="sm:hidden">
          <p className="text-[#3D322A] font-display font-bold text-base leading-snug">
            Listen & pop the matching sound
          </p>
          <p className="text-[#8A7B6E] text-xs font-semibold">
            Tap Listen anytime to hear it again
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 bg-[#FAF5EC] px-3.5 py-2 rounded-2xl border border-[#EAE0D0] whitespace-nowrap shrink-0">
          <Sparkles className="w-5 h-5 text-[#E6A93B] shrink-0" />
          <span className="font-display font-bold text-[#6E6054] text-base sm:text-lg">
            {round + 1} / {totalRounds}
          </span>
        </div>
      </div>

      {/* Shuffled Bubbles Grid (compact on short landscape phone screens!) */}
      <div className="grid grid-cols-3 gap-4 sm:gap-7 my-3 sm:my-6 w-full max-w-2xl">
        {displayBubbles.map((p, idx) => {
          const isTarget = p.letter === target.letter;
          const isSameSoundTarget =
            isTarget || (p.soundKey ?? p.letter) === (target.soundKey ?? target.letter);
          const isHinted = misses >= 2 && isTarget;
          const isWrong = wrongLetter === p.letter;
          const isPoppedTarget = popped && isSameSoundTarget;

          return (
            <button
              key={p.letter}
              data-bubble-target={isTarget ? 'true' : 'false'}
              onClick={() => handlePick(p)}
              style={{ animationDelay: `${idx * 0.25}s` }}
              className={`relative aspect-square max-h-24 sm:max-h-32 md:max-h-36 mx-auto w-full max-w-24 sm:max-w-32 md:max-w-36 rounded-full border-4 text-[#FFFDF9] font-literacy font-bold flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 wood-btn ${
                BUBBLE_COLORS[idx % BUBBLE_COLORS.length]
              } ${isPoppedTarget ? 'scale-125 opacity-0 transition-all duration-500' : 'animate-float'} ${
                isWrong ? 'animate-shake' : ''
              } ${isHinted ? 'animate-hint-glow ring-4 ring-[#E6A93B]' : ''}`}
            >
              <div className="absolute top-2.5 left-4 w-5 sm:w-7 h-2.5 sm:h-3.5 bg-white/35 rounded-full -rotate-30" />
              <span className={p.letter.length > 1 ? 'text-3xl sm:text-5xl' : 'text-4xl sm:text-6xl'}>
                {p.letter}
              </span>
              {p.isVowel && (
                <span className="text-[11px] uppercase tracking-wider font-bold bg-black/10 px-2.5 py-0.5 rounded-full mt-0.5">
                  vowel
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Skip */}
      <div className="flex items-center justify-end w-full">
        <button
          onClick={() => {
            clearTimers();
            (onSkip ?? onComplete)();
          }}
          className="text-[#9A8B7C] hover:text-[#3D322A] text-sm font-bold flex items-center gap-1 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
        >
          Skip to Blend <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
