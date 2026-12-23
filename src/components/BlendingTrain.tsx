import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Volume2, Sparkles, CheckCircle2, ArrowRight, MoveRight, SlidersHorizontal } from 'lucide-react';
import { PhonicsUnit, PhonicsWord } from '../data/units';
import { VOWEL_GRAPHEMES, splitSilentPrefix } from '../data/phonicsHelpers';
import { Illustration } from './Illustrations';
import {
  playPhoneme,
  playWord,
  playPrompt,
  playBlendSequence,
  playSuccessSfx,
  playGentleTryAgainSfx,
} from '../utils/audio';

interface Props {
  unit: PhonicsUnit;
  onComplete: () => void;
  onSkip?: () => void;
}

export const BlendingTrain: React.FC<Props> = ({ unit, onComplete, onSkip }) => {
  const [wordIdx, setWordIdx] = useState(0);
  const [activeLetterIdx, setActiveLetterIdx] = useState<number>(-1);
  const [hasBlended, setHasBlended] = useState(false);
  const [isBlending, setIsBlending] = useState(false);
  const [sliderVal, setSliderVal] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);

  const lastSlidIdxRef = useRef<number>(-1);
  const introPlayedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const current: PhonicsWord = unit.words[wordIdx];
  const prevWord: PhonicsWord | null = wordIdx > 0 ? unit.words[wordIdx - 1] : null;
  const letterCount = current.letters.length;

  useEffect(() => {
    if (!introPlayedRef.current) {
      introPlayedRef.current = true;
      playPrompt('blend_intro', 'Tap each letter, then slide to blend!');
    }
  }, []);

  const choices = useMemo(() => {
    const others = unit.words.filter((w) => w.word !== current.word);
    const picked = [
      others[wordIdx % others.length],
      others[(wordIdx + 2) % others.length],
    ].filter(Boolean);
    const list = [current, ...picked];
    const shift = wordIdx % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [unit.words, current, wordIdx]);

  const handleTapLetter = async (letter: string, idx: number) => {
    if (isBlending) return;
    setActiveLetterIdx(idx);
    await playPhoneme(current.soundKeys?.[idx] ?? letter);
    setActiveLetterIdx(-1);
  };

  const triggerFullBlend = async () => {
    if (isBlending) return;
    setIsBlending(true);
    setSliderVal(100);
    await playBlendSequence(current.letters, current.word, (step) => {
      setActiveLetterIdx(step);
    }, current.soundKeys);
    setIsBlending(false);
    setHasBlended(true);
    if (wordIdx === 0) {
      scheduleTimer(() => {
        playPrompt('pick_picture', 'Now pick the matching picture!');
      }, 250);
    }
  };

  const handleSliderChange = (val: number) => {
    setSliderVal(val);
    let bucket: number;
    if (val >= 92) {
      bucket = letterCount;
    } else {
      bucket = Math.min(letterCount - 1, Math.floor((val / 92) * letterCount));
    }
    if (bucket !== lastSlidIdxRef.current) {
      lastSlidIdxRef.current = bucket;
      if (bucket >= 0 && bucket < letterCount) {
        setActiveLetterIdx(bucket);
        playPhoneme(current.soundKeys?.[bucket] ?? current.letters[bucket]);
      } else {
        setActiveLetterIdx(letterCount);
        playWord(current.word);
        setHasBlended(true);
        scheduleTimer(() => setActiveLetterIdx(-1), 650);
      }
    }
  };

  const handleSelectPicture = (chosen: PhonicsWord) => {
    if (solved || !hasBlended) return;
    if (chosen.word === current.word) {
      playSuccessSfx();
      scheduleTimer(() => playWord(current.word), 240);
      setSolved(true);
      setWrongChoice(null);
      scheduleTimer(() => {
        if (wordIdx + 1 < unit.words.length) {
          setWordIdx((i) => i + 1);
          setHasBlended(false);
          setSolved(false);
          setMisses(0);
          setSliderVal(0);
          lastSlidIdxRef.current = -1;
        } else {
          onComplete();
        }
      }, 1200);
    } else {
      playGentleTryAgainSfx();
      setWrongChoice(chosen.word);
      setMisses((m) => m + 1);
      scheduleTimer(() => setWrongChoice(null), 450);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-4xl mx-auto px-4 py-2 gap-4">
      {/* Top Prompt */}
      <div className="w-full flex items-center justify-between storybook-card rounded-3xl px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EBF3F8] text-[#6395B8] flex items-center justify-center">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-display font-bold text-[#3D322A]">
                Slide & Blend
              </h2>
              {prevWord && prevWord.letters.length === current.letters.length && (
                <span className="hidden sm:inline-flex items-center gap-1 text-xs font-display font-bold bg-[#FAF5EC] text-[#9A8B7C] border border-[#EAE0D0] px-2.5 py-0.5 rounded-full">
                  {prevWord.word} → ?
                </span>
              )}
            </div>
            <p className="text-sm text-[#8A7B6E] font-semibold">
              {hasBlended
                ? 'Great reading! Now tap the matching picture below'
                : 'Tap each wooden tile, then slide left to right to blend'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-[#FAF5EC] px-3.5 py-2 rounded-2xl border border-[#EAE0D0] whitespace-nowrap shrink-0">
          <Sparkles className="w-5 h-5 text-[#E6A93B] shrink-0" />
          <span className="font-display font-bold text-[#6E6054] text-base sm:text-lg">
            {wordIdx + 1} / {unit.words.length}
          </span>
        </div>
      </div>

      {/* Blending Board + Left-to-Right Slider */}
      <div className="w-full storybook-card rounded-[2rem] p-4 sm:p-6 flex flex-col items-center gap-5">
        <div className="flex items-center justify-center gap-2 sm:gap-5 w-full">
          {current.letters.map((letter, idx) => {
            const isSilent = current.soundKeys?.[idx] === 'silent';
            const isVowel = VOWEL_GRAPHEMES.has(letter) && !isSilent;
            const isActive = activeLetterIdx === idx || activeLetterIdx === letterCount;
            const changedFromPrev =
              prevWord &&
              prevWord.letters.length === current.letters.length &&
              prevWord.letters[idx] !== letter;
            return (
              <button
                key={`${wordIdx}-${idx}`}
                onClick={() => handleTapLetter(letter, idx)}
                className={`wood-btn relative ${
                  letterCount === 4 ? 'w-16 h-20 sm:w-24 sm:h-26' : 'w-20 h-22 sm:w-28 sm:h-28'
                } ${
                  letter.length > 1 ? 'text-3xl sm:text-5xl' : letterCount === 4 ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-6xl'
                } rounded-2xl sm:rounded-3xl font-literacy font-bold flex flex-col items-center justify-center cursor-pointer transition-transform ${
                  isSilent
                    ? 'bg-[#9B82B8] text-[#FFFDF9] border-2 border-[#886EA6]'
                    : isVowel
                    ? 'bg-[#D87A88] text-[#FFFDF9] border-2 border-[#C76876]'
                    : 'bg-[#6395B8] text-[#FFFDF9] border-2 border-[#5283A6]'
                } ${isActive ? 'scale-110 ring-4 ring-[#E6A93B]' : ''} ${
                  changedFromPrev ? 'animate-pop' : ''
                }`}
              >
                <span>
                  {(() => {
                    const silentSplit = splitSilentPrefix(letter);
                    return silentSplit ? (
                      <>
                        <span className="opacity-45 underline decoration-dotted decoration-2 underline-offset-4">
                          {silentSplit.silent}
                        </span>
                        <span>{silentSplit.spoken}</span>
                      </>
                    ) : (
                      letter
                    );
                  })()}
                </span>
                {isSilent || splitSilentPrefix(letter) ? (
                  <Sparkles className="w-3.5 h-3.5 text-[#F5DCA8] mt-0.5" />
                ) : (
                  <span className="w-2.5 h-2.5 rounded-full bg-white/70 mt-1" />
                )}
              </button>
            );
          })}
        </div>

        {/* Left-to-Right Swipe-to-Blend Track with Live Warm Fill Trail & Phoneme Detents */}
        <div className="w-full max-w-md flex items-center gap-3 bg-[#FAF5EC] px-4 py-3 rounded-2xl border border-[#EAE0D0]">
          <MoveRight className="w-6 h-6 text-[#D97757] shrink-0" />
          <div className="flex-1 flex flex-col gap-1.5">
            <input
              type="range"
              min={0}
              max={100}
              value={sliderVal}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              aria-label="Slide to blend"
              style={{
                background: `linear-gradient(to right, #E6A93B 0%, #D97757 ${sliderVal}%, #EDE3D3 ${sliderVal}%)`,
              }}
              className="blend-slider w-full cursor-pointer"
            />
            <div className="flex items-center justify-between px-2" aria-hidden="true">
              {current.letters.map((_, dIdx) => {
                const passed = sliderVal >= Math.round(((dIdx + 0.5) / letterCount) * 92);
                return (
                  <span
                    key={dIdx}
                    className={`w-2 h-2 rounded-full transition-all ${
                      passed ? 'bg-[#D97757] scale-125' : 'bg-[#D8CBB8]'
                    }`}
                  />
                );
              })}
              <span
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  sliderVal >= 92 ? 'bg-[#6B9B7B] scale-125' : 'bg-[#D8CBB8]'
                }`}
              />
            </div>
          </div>
          <button
            onClick={triggerFullBlend}
            disabled={isBlending}
            className={`wood-btn shrink-0 px-4 py-2 rounded-xl font-display font-bold text-base text-[#FFFDF9] flex items-center gap-1.5 cursor-pointer ${
              hasBlended
                ? 'bg-[#6B9B7B]'
                : 'bg-[#D97757] animate-hint-glow'
            }`}
          >
            <Volume2 className="w-5 h-5" />
            Blend
          </button>
        </div>
      </div>

      {/* Picture Match (Revealed AFTER blending!) */}
      {hasBlended ? (
        <div className="w-full grid grid-cols-3 gap-4 sm:gap-6 animate-pop">
          {choices.map((item) => {
            const isCorrect = item.word === current.word;
            const isHinted = misses >= 2 && isCorrect;
            const isWrong = wrongChoice === item.word;
            const isSolvedCard = solved && isCorrect;

            return (
              <button
                key={item.word}
                onClick={() => handleSelectPicture(item)}
                className={`wood-btn relative bg-[#FFFDF9] rounded-3xl p-4 flex flex-col items-center justify-center gap-2 border-3 cursor-pointer transition-all ${
                  isSolvedCard
                    ? 'border-[#6B9B7B] bg-[#F2F8F4] scale-104'
                    : isHinted
                    ? 'border-[#E6A93B] animate-hint-glow'
                    : 'border-[#EAE0D0] hover:border-[#D97757]/60'
                } ${isWrong ? 'animate-shake border-[#D87A88]' : ''}`}
              >
                <Illustration name={item.illustration} className="w-24 h-24 sm:w-28 sm:h-28" />
                {isSolvedCard && (
                  <>
                    <span className="text-xl font-display font-bold text-[#4C7A5C] animate-pop">
                      {item.word}
                    </span>
                    <div className="absolute top-3 right-3 text-[#6B9B7B] animate-pop">
                      <CheckCircle2 className="w-7 h-7 fill-[#E8F3EC]" />
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="w-full flex-1 min-h-32 bg-[#FFFDF9]/65 rounded-3xl border-2 border-dashed border-[#DFD3C0] flex items-center justify-center gap-2 text-[#9A8B7C] font-display font-semibold text-lg">
          <MoveRight className="w-5 h-5 text-[#D97757]" />
          Slide the track or tap Blend to reveal the pictures
        </div>
      )}

      <div className="w-full flex justify-end">
        <button
          onClick={() => {
            clearTimers();
            (onSkip ?? onComplete)();
          }}
          className="text-[#9A8B7C] hover:text-[#3D322A] text-sm font-bold flex items-center gap-1 px-3 py-1 rounded-xl cursor-pointer transition-colors"
        >
          Skip to Sound Boxes <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
