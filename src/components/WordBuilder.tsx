import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Volume2, Sparkles, ArrowRight, RotateCcw, Grid2X2, CheckCircle2 } from 'lucide-react';
import { PhonicsUnit, PhonicsWord } from '../data/units';
import { VOWEL_GRAPHEMES, splitSilentPrefix } from '../data/phonicsHelpers';
import { Illustration } from './Illustrations';
import {
  playPhoneme,
  playWord,
  playPrompt,
  playBlendSequence,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
} from '../utils/audio';

interface Props {
  unit: PhonicsUnit;
  onComplete: () => void;
  onSkip?: () => void;
}

export const WordBuilder: React.FC<Props> = ({ unit, onComplete, onSkip }) => {
  // Cover BOTH halves of a 6-word unit (e.g. kn + wr, ue + ew, ce + ge, ai + ay)
  const challengeWords = useMemo(() => {
    if (unit.words.length >= 6) {
      return [unit.words[0], unit.words[1], unit.words[4], unit.words[5]];
    }
    return unit.words.slice(0, 4);
  }, [unit.words]);

  const [idx, setIdx] = useState(0);
  const current: PhonicsWord = challengeWords[idx];
  const letterCount = current.letters.length;

  const [filled, setFilled] = useState<(string | null)[]>(() => Array(letterCount).fill(null));
  const [wrongTile, setWrongTile] = useState<string | null>(null);
  const [slotMisses, setSlotMisses] = useState(0);
  const [solved, setSolved] = useState(false);
  const [listeningBoxIdx, setListeningBoxIdx] = useState<number>(-1);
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

  const nextSlot = filled.findIndex((x) => x === null);

  const tiles = useMemo(() => {
    const needed = [...current.letters];
    const wordSoundKeys = new Set(
      current.letters.map((l, i) => current.soundKeys?.[i] ?? l)
    );
    const pool = unit.phonemes
      .filter((p) => {
        if (needed.includes(p.letter) || p.letter.includes('_')) return false;
        const pSound = p.soundKey ?? p.letter;
        // Avoid adding a distractor with the exact same sound as a letter in this word (e.g. 'ce' in 'city')
        return !wordSoundKeys.has(pSound);
      })
      .map((p) => p.letter);
    const extras = pool.slice(0, 2);
    const combined = [...needed, ...extras];
    return combined
      .map((letter, i) => ({
        letter,
        id: `${letter}-${i}`,
        sort: (letter.charCodeAt(0) * 7 + idx * 13 + i * 5) % 29,
      }))
      .sort((a, b) => a.sort - b.sort);
  }, [current, unit.phonemes, idx]);

  const speakSoundAndWord = useCallback(() => {
    playBlendSequence(
      current.letters,
      current.word,
      (step) => setListeningBoxIdx(step),
      current.soundKeys
    );
  }, [current]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!introPlayedRef.current) {
        introPlayedRef.current = true;
        await playPrompt('build_intro', 'Listen to the word, and build it in the boxes!');
        await new Promise((r) => setTimeout(r, 250));
      } else {
        await new Promise((r) => setTimeout(r, 320));
      }
      if (!cancelled) {
        speakSoundAndWord();
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [idx, speakSoundAndWord]);

  const handleTileTap = (letter: string, tileId: string) => {
    if (solved || nextSlot === -1) return;
    const expected = current.letters[nextSlot];

    if (letter === expected) {
      playPopSfx();
      playPhoneme(current.soundKeys?.[nextSlot] ?? letter);
      const updated = [...filled];
      updated[nextSlot] = letter;
      setFilled(updated);
      setSlotMisses(0);
      setWrongTile(null);

      if (nextSlot === letterCount - 1) {
        setSolved(true);
        scheduleTimer(() => {
          playSuccessSfx();
          scheduleTimer(() => playWord(current.word), 250);
        }, 320);

        scheduleTimer(() => {
          if (idx + 1 < challengeWords.length) {
            const nextLen = challengeWords[idx + 1].letters.length;
            setIdx((i) => i + 1);
            setFilled(Array(nextLen).fill(null));
            setSolved(false);
            setSlotMisses(0);
          } else {
            onComplete();
          }
        }, 1450);
      }
    } else {
      playGentleTryAgainSfx();
      setWrongTile(tileId);
      const nextMisses = slotMisses + 1;
      setSlotMisses(nextMisses);
      scheduleTimer(() => setWrongTile(null), 420);
      if (nextMisses >= 2) {
        const expectedSound = current.soundKeys?.[nextSlot] ?? expected;
        scheduleTimer(() => playPhoneme(expectedSound), 500);
      }
    }
  };

  const handleResetSlots = () => {
    if (solved) return;
    setFilled(Array(letterCount).fill(null));
    setSlotMisses(0);
  };

  const expectedLetter = nextSlot !== -1 ? current.letters[nextSlot] : null;

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-4xl mx-auto px-4 py-2 gap-4">
      {/* Header */}
      <div className="w-full flex items-center justify-between gap-2 storybook-card rounded-3xl px-4 sm:px-6 py-3 sm:py-3.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-[#F2EDF7] text-[#9B82B8] flex items-center justify-center shrink-0">
            <Grid2X2 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-display font-bold text-[#3D322A] leading-tight">
              Sound Boxes
            </h2>
            <p className="text-xs sm:text-sm text-[#8A7B6E] font-semibold">
              {slotMisses >= 2
                ? 'Look at the glowing wooden tile for a hint'
                : 'Tap each letter in order to spell the word'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-[#FAF5EC] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl border border-[#EAE0D0] whitespace-nowrap shrink-0">
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#E6A93B] shrink-0" />
          <span className="font-display font-bold text-[#6E6054] text-sm sm:text-lg">
            {idx + 1} / {challengeWords.length}
          </span>
        </div>
      </div>

      {/* Main Card: Picture + Audio + 3 or 4 Elkonin Sound Boxes */}
      <div className="w-full storybook-card rounded-[2rem] p-6 flex flex-col sm:flex-row items-center justify-around gap-6">
        <div className="flex flex-col items-center gap-3">
          <div
            onClick={speakSoundAndWord}
            className="w-36 h-36 bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] flex items-center justify-center cursor-pointer hover:scale-105 transition-transform p-2"
          >
            <Illustration name={current.illustration} className="w-30 h-30" />
          </div>
          <button
            onClick={speakSoundAndWord}
            className="wood-btn flex items-center gap-2 bg-[#9B82B8] text-[#FFFDF9] font-display font-bold px-6 py-2.5 rounded-2xl text-lg cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            Hear Sounds
          </button>
        </div>

        {/* Dynamic 2, 3, or 4 Connected Elkonin Sound Boxes */}
        <div className="flex flex-col items-center gap-4 max-w-full">
          <div className="flex items-center gap-2 sm:gap-3 bg-[#F3ECE0] p-2.5 sm:p-3 rounded-[2rem] border border-[#E3D7C5]">
            {filled.map((char, sIdx) => {
              const isCurrent = sIdx === nextSlot && !solved;
              const isListening = listeningBoxIdx === sIdx || listeningBoxIdx === letterCount;
              const isSilent = current.soundKeys?.[sIdx] === 'silent';
              const isVowelSlot = VOWEL_GRAPHEMES.has(current.letters[sIdx]) && !isSilent;
              const isMulti = (char ?? current.letters[sIdx]).length > 1;
              return (
                <div
                  key={sIdx}
                  onClick={() => {
                    playPhoneme(current.soundKeys?.[sIdx] ?? current.letters[sIdx]);
                  }}
                  className={`${
                    letterCount === 4 ? 'w-14 h-16 sm:w-22 sm:h-24' : 'w-20 h-20 sm:w-28 sm:h-28'
                  } ${
                    isMulti ? 'text-2xl sm:text-4xl' : letterCount === 4 ? 'text-3xl sm:text-5xl' : 'text-4xl sm:text-6xl'
                  } rounded-2xl border-3 flex flex-col items-center justify-center font-literacy font-bold transition-all cursor-pointer ${
                    char
                      ? isSilent
                        ? 'bg-[#9B82B8] border-[#886EA6] text-[#FFFDF9] animate-pop'
                        : isVowelSlot
                        ? 'bg-[#D87A88] border-[#C76876] text-[#FFFDF9] animate-pop'
                        : 'bg-[#6395B8] border-[#5283A6] text-[#FFFDF9] animate-pop'
                      : isCurrent
                      ? 'bg-[#FFFDF9] border-dashed border-[#D97757] text-[#D97757] animate-breathe'
                      : 'bg-[#FFFDF9]/80 border-dashed border-[#D6C9B6] text-[#D6C9B6]'
                  } ${isListening ? 'ring-4 ring-[#E6A93B] scale-108' : ''} ${solved ? 'ring-4 ring-[#6B9B7B]' : ''}`}
                >
                  <span>
                    {char
                      ? (() => {
                          const silentSplit = splitSilentPrefix(char);
                          return silentSplit ? (
                            <>
                              <span className="opacity-45 underline decoration-dotted decoration-2 underline-offset-4">
                                {silentSplit.silent}
                              </span>
                              <span>{silentSplit.spoken}</span>
                            </>
                          ) : (
                            char
                          );
                        })()
                      : ''}
                  </span>
                  {!char && (
                    <span className="w-3 h-3 rounded-full bg-[#D6C9B6]" />
                  )}
                </div>
              );
            })}
          </div>

          {!solved && filled.some(Boolean) && (
            <button
              onClick={handleResetSlots}
              className="text-[#9A8B7C] hover:text-[#3D322A] text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
          )}
          {solved && (
            <div className="animate-pop flex items-center gap-2 text-[#4C7A5C] font-display font-bold text-2xl">
              <CheckCircle2 className="w-7 h-7 text-[#6B9B7B]" />
              {current.word}
            </div>
          )}
        </div>
      </div>

      {/* Wooden Letter Tiles Bank — fits 5 tiles in a single row on 390px mobile */}
      <div className="w-full flex items-center justify-center gap-2.5 sm:gap-5 flex-wrap py-2">
        {tiles.map((tile) => {
          const isHint = slotMisses >= 2 && tile.letter === expectedLetter && !solved;
          const isWrong = wrongTile === tile.id;
          return (
            <button
              key={tile.id}
              onClick={() => handleTileTap(tile.letter, tile.id)}
              className={`wood-btn w-15 h-15 sm:w-22 sm:h-22 rounded-2xl sm:rounded-3xl bg-[#F3DFB9] border-2 border-[#E0C79B] text-[#4E3B28] font-literacy font-bold ${
                tile.letter.length > 1 ? 'text-2xl sm:text-4xl' : 'text-3xl sm:text-5xl'
              } flex items-center justify-center cursor-pointer ${
                isHint ? 'animate-hint-glow ring-4 ring-[#E6A93B] scale-110' : ''
              } ${isWrong ? 'animate-shake bg-[#F2D5D9] border-[#D87A88]' : ''}`}
            >
              {(() => {
                const silentSplit = splitSilentPrefix(tile.letter);
                return silentSplit ? (
                  <span className="inline-flex items-baseline">
                    <span className="opacity-45 text-[#886EA6] underline decoration-dotted decoration-2 underline-offset-4">
                      {silentSplit.silent}
                    </span>
                    <span>{silentSplit.spoken}</span>
                  </span>
                ) : (
                  tile.letter
                );
              })()}
            </button>
          );
        })}
      </div>

      <div className="w-full flex justify-end">
        <button
          onClick={() => {
            clearTimers();
            (onSkip ?? onComplete)();
          }}
          className="text-[#9A8B7C] hover:text-[#3D322A] text-sm font-bold flex items-center gap-1 px-3 py-1 rounded-xl cursor-pointer transition-colors"
        >
          Skip to Story <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
