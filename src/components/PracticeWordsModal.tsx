import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Volume2, Sparkles, Check, BookMarked, Shuffle } from 'lucide-react';
import {
  playWord,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
  stopCurrentSpeech,
} from '../utils/audio';

interface Props {
  words: string[];
  onRemoveWord: (word: string) => void;
  onClose: () => void;
}

export const PracticeWordsModal: React.FC<Props> = ({ words, onRemoveWord, onClose }) => {
  const [quizActive, setQuizActive] = useState(false);
  const [quizTarget, setQuizTarget] = useState<string | null>(null);
  const [quizWrong, setQuizWrong] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizLocked, setQuizLocked] = useState(false);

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

  const pickNextWord = useCallback(
    (list: string[], exclude?: string | null) => {
      if (list.length === 0) {
        setQuizActive(false);
        setQuizTarget(null);
        return;
      }
      const pool = list.length > 1 ? list.filter((w) => w !== exclude) : list;
      const next = pool[Math.floor(Math.random() * pool.length)] ?? list[0];
      setQuizTarget(next);
      setQuizWrong(null);
      setQuizLocked(false);
      scheduleTimer(() => playWord(next), 220);
    },
    [scheduleTimer]
  );

  const handleToggleQuiz = () => {
    clearTimers();
    stopCurrentSpeech();
    if (quizActive) {
      setQuizActive(false);
      setQuizTarget(null);
      setQuizWrong(null);
      setQuizLocked(false);
    } else {
      setQuizActive(true);
      setQuizScore(0);
      pickNextWord(words);
    }
  };

  const handleWordTap = (word: string) => {
    if (!quizActive) {
      playPopSfx();
      playWord(word);
      return;
    }
    if (quizLocked || !quizTarget) return;
    if (word === quizTarget) {
      setQuizLocked(true);
      playSuccessSfx();
      setQuizScore((s) => s + 1);
      scheduleTimer(() => pickNextWord(words, word), 750);
    } else {
      playGentleTryAgainSfx();
      setQuizWrong(word);
      scheduleTimer(() => setQuizWrong(null), 420);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-xl w-full p-6 animate-pop max-h-[85vh] overflow-y-auto space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-[#6395B8]">
            <BookMarked className="w-6 h-6 shrink-0" />
            <div>
              <h3 className="text-xl font-display font-bold text-[#3D322A]">
                My Practice Words
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Words you tapped while reading stories appear here for easy review
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {words.length >= 2 && (
              <button
                onClick={handleToggleQuiz}
                className={`wood-btn px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                  quizActive ? 'bg-[#D87A88] text-white' : 'bg-[#E6A93B] text-[#FFFDF9]'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                {quizActive ? 'Stop Quiz' : 'Quiz Me!'}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {quizActive && quizTarget && (
          <div className="bg-[#FAF0DC] border-2 border-[#E6C994] rounded-2xl px-4 py-3 flex items-center justify-between animate-pop">
            <div className="flex items-center gap-3">
              <button
                onClick={() => playWord(quizTarget)}
                className="wood-btn px-3.5 py-1.5 rounded-xl bg-[#D97757] text-white font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Listen Again
              </button>
              <span className="font-display font-bold text-[#5C4E43] text-sm">
                Tap the word you hear!
              </span>
            </div>
            <span className="font-display font-bold text-[#B87D28] flex items-center gap-1 text-sm">
              <Sparkles className="w-4 h-4" /> {quizScore}
            </span>
          </div>
        )}

        {words.length === 0 ? (
          <div className="bg-[#FAF5EC] rounded-3xl border-2 border-dashed border-[#DFD3C0] p-8 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-[#E6A93B] mx-auto" />
            <p className="font-display font-bold text-lg text-[#3D322A]">
              No practice words yet!
            </p>
            <p className="text-sm font-semibold text-[#8A7B6E]">
              Tap any tricky word inside a storybook and it will be saved right here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {words.map((word) => {
              const isWrong = quizWrong === word;
              return (
                <div
                  key={word}
                  className={`bg-[#FAF5EC] border-2 rounded-2xl p-3 flex flex-col items-center gap-2 transition-all ${
                    isWrong ? 'animate-shake border-[#D87A88] bg-[#FBF0F2]' : 'border-[#EAE0D0]'
                  }`}
                >
                  <button
                    onClick={() => handleWordTap(word)}
                    className="w-full py-1.5 flex items-center justify-center gap-1.5 font-literacy font-bold text-2xl text-[#3D322A] hover:text-[#D97757] cursor-pointer"
                  >
                    <span>{word}</span>
                    {!quizActive && <Volume2 className="w-4 h-4 text-[#6395B8]" />}
                  </button>
                  {!quizActive && (
                    <button
                      onClick={() => onRemoveWord(word)}
                      className="text-xs font-display font-bold text-[#6B9B7B] hover:text-[#4C7A5C] bg-[#E8F3EC] px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> I know it!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
