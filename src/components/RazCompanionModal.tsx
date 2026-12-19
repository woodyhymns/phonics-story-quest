import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  X,
  Volume2,
  Check,
  Sparkles,
  Plus,
  Trash2,
  PenTool,
  Grid2X2,
  BookOpenCheck,
  Shuffle,
} from 'lucide-react';
import { RAZ_DECKS, RazLevel, getRazSoundTiles } from '../data/razWords';
import {
  getRazMasteredStorageKey,
  getRazCustomStorageKey,
  getRazMetaStorageKey,
} from '../data/profiles';
import {
  playWord,
  playPhoneme,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
  stopCurrentSpeech,
} from '../utils/audio';

interface Props {
  profileId?: string;
  onClose: () => void;
}

function loadSet(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return [];
}

function saveList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function recordRazMetaMutation(
  metaKey: string,
  bucket: 'mastered' | 'custom',
  words: string[],
  present: boolean
) {
  try {
    const raw = localStorage.getItem(metaKey);
    const parsed = raw ? JSON.parse(raw) : {};
    const next =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? { ...parsed }
        : {};
    const prevBucket =
      next[bucket] && typeof next[bucket] === 'object' && !Array.isArray(next[bucket])
        ? { ...next[bucket] }
        : {};
    const now = Date.now();
    for (const w of words) {
      prevBucket[w] = { present, updatedAt: now };
    }
    next[bucket] = prevBucket;
    localStorage.setItem(metaKey, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export const RazCompanionModal: React.FC<Props> = ({ profileId = 'default', onClose }) => {
  const masteredKey = getRazMasteredStorageKey(profileId);
  const customKey = getRazCustomStorageKey(profileId);
  const metaKey = getRazMetaStorageKey(profileId);
  const [tab, setTab] = useState<'decks' | 'custom'>('decks');
  const [level, setLevel] = useState<RazLevel>('A');
  const [mastered, setMastered] = useState<string[]>(() => loadSet(masteredKey));

  // Quick Quiz state for RAZ Decks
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

  // Custom RAZ Words state
  const [customWords, setCustomWords] = useState<string[]>(() => {
    const saved = loadSet(customKey);
    return saved.length > 0 ? saved : ['jump', 'play', 'look', 'come'];
  });
  const [newWordInput, setNewWordInput] = useState('');
  const [activeCustom, setActiveCustom] = useState<string | null>(null);
  const [practiceMode, setPracticeMode] = useState<'spell' | 'trace'>('spell');
  const [filledIdx, setFilledIdx] = useState(0);
  const [wrongTile, setWrongTile] = useState<string | null>(null);

  // Mini handwriting canvas ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const deck = RAZ_DECKS.find((d) => d.level === level) ?? RAZ_DECKS[0];
  const masteredInDeck = deck.words.filter((w) => mastered.includes(w.toLowerCase())).length;

  const toggleMastered = (word: string) => {
    const key = word.toLowerCase();
    const wasMastered = mastered.includes(key);
    const next = wasMastered
      ? mastered.filter((w) => w !== key)
      : [...mastered, key];
    setMastered(next);
    saveList(masteredKey, next);
    recordRazMetaMutation(metaKey, 'mastered', [key], !wasMastered);
    if (!wasMastered) playSuccessSfx();
  };

  const pickNextQuizWord = (words: string[], exclude?: string | null) => {
    const pool = words.filter((w) => w !== exclude);
    const next = pool[Math.floor(Math.random() * pool.length)] ?? words[0];
    setQuizTarget(next);
    setQuizWrong(null);
    setQuizLocked(false);
    scheduleTimer(() => playWord(next), 220);
  };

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
      pickNextQuizWord(deck.words);
    }
  };

  const handleDeckCardTap = (word: string) => {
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
      scheduleTimer(() => pickNextQuizWord(deck.words, word), 750);
    } else {
      playGentleTryAgainSfx();
      setQuizWrong(word);
      scheduleTimer(() => setQuizWrong(null), 420);
    }
  };

  // Custom RAZ Word handlers
  const handleAddCustomWords = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newWordInput
      .split(/[\s,]+/)
      .map((w) => w.trim().toLowerCase().replace(/[^a-z]/g, ''))
      .filter((w) => w.length >= 2 && w.length <= 10);
    if (parsed.length === 0) return;
    const next = Array.from(new Set([...parsed, ...customWords])).slice(0, 16);
    setCustomWords(next);
    saveList(customKey, next);
    recordRazMetaMutation(metaKey, 'custom', parsed, true);
    setNewWordInput('');
    setActiveCustom(parsed[0]);
    setFilledIdx(0);
    playWord(parsed[0]);
  };

  const handleRemoveCustom = (w: string) => {
    const next = customWords.filter((x) => x !== w);
    setCustomWords(next);
    saveList(customKey, next);
    recordRazMetaMutation(metaKey, 'custom', [w], false);
    if (activeCustom === w) setActiveCustom(null);
  };

  const customChunks = useMemo(
    () => (activeCustom ? getRazSoundTiles(activeCustom) : []),
    [activeCustom]
  );

  const customTiles = useMemo(() => {
    if (!activeCustom) return [];
    const arr = customChunks.map(({ letters: ch }, i) => ({
      ch,
      id: `${ch}-${i}`,
      sort: (ch.charCodeAt(0) * 11 + i * 7) % 23,
    }));
    arr.sort((a, b) => a.sort - b.sort);
    return arr;
  }, [activeCustom, customChunks]);

  const handleTapCustomTile = (tile: { ch: string; id: string }) => {
    if (!activeCustom || filledIdx >= customChunks.length) return;
    const expected = customChunks[filledIdx];
    if (tile.ch === expected.letters) {
      playPopSfx();
      playPhoneme(expected.soundKey);
      const nextIdx = filledIdx + 1;
      setFilledIdx(nextIdx);
      if (nextIdx === customChunks.length) {
        const targetWord = activeCustom;
        scheduleTimer(() => {
          playSuccessSfx();
          scheduleTimer(() => playWord(targetWord), 250);
        }, 250);
      }
    } else {
      playGentleTryAgainSfx();
      setWrongTile(tile.id);
      scheduleTimer(() => setWrongTile(null), 400);
    }
  };

  // Mini Canvas drawing
  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-3xl w-full p-5 sm:p-6 animate-pop max-h-[92vh] overflow-y-auto flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#6B9B7B]">
            <BookOpenCheck className="w-6 h-6" />
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-[#3D322A]">
                RAZ Reading Companion
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                High-frequency sight words & custom practice for today&apos;s RAZ books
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

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 bg-[#FAF5EC] p-1.5 rounded-2xl border border-[#EAE0D0] w-fit">
          <button
            onClick={() => {
              clearTimers();
              stopCurrentSpeech();
              setTab('decks');
            }}
            className={`px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer transition-all ${
              tab === 'decks'
                ? 'bg-[#D97757] text-[#FFFDF9] shadow-xs'
                : 'text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            RAZ Sight Words (A–F)
          </button>
          <button
            onClick={() => {
              clearTimers();
              stopCurrentSpeech();
              setTab('custom');
              setQuizActive(false);
              setQuizTarget(null);
              setQuizLocked(false);
            }}
            className={`px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer transition-all ${
              tab === 'custom'
                ? 'bg-[#6395B8] text-[#FFFDF9] shadow-xs'
                : 'text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            Today&apos;s RAZ Words
          </button>
        </div>

        {tab === 'decks' ? (
          <div className="space-y-4">
            {/* Level Selector + Quiz Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {RAZ_DECKS.map((d) => (
                  <button
                    key={d.level}
                    onClick={() => {
                      clearTimers();
                      stopCurrentSpeech();
                      setLevel(d.level);
                      setQuizActive(false);
                      setQuizTarget(null);
                      setQuizWrong(null);
                      setQuizLocked(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-2xl font-display font-bold text-sm border-2 cursor-pointer transition-all ${
                      level === d.level
                        ? `${d.accent} text-[#FFFDF9] border-transparent`
                        : 'bg-[#FFFDF9] text-[#6E6054] border-[#EAE0D0]'
                    }`}
                  >
                    {d.title}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-display font-bold text-[#6B9B7B] bg-[#E8F3EC] px-3 py-1.5 rounded-xl">
                  {masteredInDeck} / {deck.words.length} mastered
                </span>
                <button
                  onClick={handleToggleQuiz}
                  className={`wood-btn px-4 py-1.5 rounded-2xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer ${
                    quizActive
                      ? 'bg-[#D87A88] text-white'
                      : 'bg-[#E6A93B] text-[#FFFDF9]'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                  {quizActive ? 'Stop Quiz' : 'Quick Quiz'}
                </button>
              </div>
            </div>

            {/* Active Quiz Banner */}
            {quizActive && quizTarget && (
              <div className="bg-[#FAF0DC] border-2 border-[#E6C994] rounded-2xl px-4 py-3 flex items-center justify-between animate-pop">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => playWord(quizTarget)}
                    className="wood-btn px-4 py-2 rounded-xl bg-[#D97757] text-white font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Listen Again
                  </button>
                  <span className="font-display font-bold text-[#5C4E43] text-sm sm:text-base">
                    Tap the word you hear!
                  </span>
                </div>
                <span className="font-display font-bold text-[#B87D28] flex items-center gap-1">
                  <Sparkles className="w-4 h-4" /> {quizScore}
                </span>
              </div>
            )}

            {/* 16 Word Cards Grid */}
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {deck.words.map((word) => {
                const isDone = mastered.includes(word.toLowerCase());
                const isWrong = quizWrong === word;
                return (
                  <div
                    key={word}
                    className={`relative rounded-2xl border-2 p-2.5 flex flex-col items-center justify-between gap-1.5 transition-all ${
                      isDone
                        ? 'bg-[#F2F8F4] border-[#BBD6C4]'
                        : 'bg-[#FAF5EC] border-[#EAE0D0]'
                    } ${isWrong ? 'animate-shake border-[#D87A88]' : ''}`}
                  >
                    <button
                      onClick={() => handleDeckCardTap(word)}
                      className="w-full py-2 font-literacy font-bold text-2xl sm:text-3xl text-[#3D322A] hover:text-[#D97757] cursor-pointer"
                    >
                      {word}
                    </button>
                    {!quizActive && (
                      <button
                        onClick={() => toggleMastered(word)}
                        aria-label={`Mark ${word} mastered`}
                        className={`text-[11px] font-display font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 cursor-pointer ${
                          isDone
                            ? 'bg-[#6B9B7B] text-white'
                            : 'bg-[#FFFDF9] text-[#9A8B7C] border border-[#EAE0D0]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {isDone ? 'Mastered' : 'Know it'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Tab 2: Today's Custom RAZ Words (Sound Boxes + Trace Pad) */
          <div className="space-y-4">
            <form onSubmit={handleAddCustomWords} className="flex gap-2">
              <input
                type="text"
                value={newWordInput}
                onChange={(e) => setNewWordInput(e.target.value)}
                placeholder="Type tricky RAZ words (e.g. jump, ship, duck)..."
                className="flex-1 rounded-2xl bg-[#FAF5EC] border-2 border-[#EAE0D0] focus:border-[#6395B8] focus:outline-none px-4 py-2.5 text-sm font-semibold text-[#3D322A] select-text"
              />
              <button
                type="submit"
                disabled={!newWordInput.trim()}
                className="wood-btn px-5 py-2.5 rounded-2xl bg-[#6395B8] text-[#FFFDF9] font-display font-bold text-sm flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>

            {/* Saved Custom Word Chips */}
            <div className="flex flex-wrap gap-2">
              {customWords.map((w) => {
                const isSelected = activeCustom === w;
                return (
                  <div
                    key={w}
                    className={`flex items-center rounded-2xl border-2 overflow-hidden ${
                      isSelected
                        ? 'bg-[#6395B8] border-[#5283A6] text-white'
                        : 'bg-[#FAF5EC] border-[#EAE0D0] text-[#3D322A]'
                    }`}
                  >
                    <button
                      onClick={() => {
                        clearTimers();
                        setActiveCustom(w);
                        setFilledIdx(0);
                        setWrongTile(null);
                        clearCanvas();
                        playWord(w);
                      }}
                      className="px-3.5 py-1.5 font-literacy font-bold text-lg cursor-pointer"
                    >
                      {w}
                    </button>
                    <button
                      onClick={() => handleRemoveCustom(w)}
                      aria-label={`Remove ${w}`}
                      className="px-2 py-1.5 opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Mini Practice Area for Selected Custom Word */}
            {activeCustom ? (
              <div className="bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => playWord(activeCustom)}
                    className="wood-btn px-4 py-2 rounded-2xl bg-[#D97757] text-white font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Hear &quot;{activeCustom}&quot;
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setPracticeMode('spell');
                        setFilledIdx(0);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-xs flex items-center gap-1 cursor-pointer ${
                        practiceMode === 'spell'
                          ? 'bg-[#9B82B8] text-white'
                          : 'bg-[#FFFDF9] text-[#6E6054]'
                      }`}
                    >
                      <Grid2X2 className="w-3.5 h-3.5" /> Sound Boxes
                    </button>
                    <button
                      onClick={() => {
                        setPracticeMode('trace');
                        setTimeout(clearCanvas, 0);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-xs flex items-center gap-1 cursor-pointer ${
                        practiceMode === 'trace'
                          ? 'bg-[#6395B8] text-white'
                          : 'bg-[#FFFDF9] text-[#6E6054]'
                      }`}
                    >
                      <PenTool className="w-3.5 h-3.5" /> Trace & Write
                    </button>
                  </div>
                </div>

                {practiceMode === 'spell' ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {customChunks.map(({ letters: ch }, idx) => {
                        const isFilled = idx < filledIdx;
                        return (
                          <div
                            key={idx}
                            className={`w-16 h-16 rounded-2xl border-3 flex items-center justify-center font-literacy font-bold text-3xl ${
                              isFilled
                                ? 'bg-[#6B9B7B] border-[#598769] text-white animate-pop'
                                : idx === filledIdx
                                ? 'bg-[#FFFDF9] border-dashed border-[#D97757]'
                                : 'bg-[#FFFDF9]/80 border-dashed border-[#DFD3C0]'
                            }`}
                          >
                            {isFilled ? ch : ''}
                          </div>
                        );
                      })}
                    </div>

                    {filledIdx === customChunks.length ? (
                      <div className="animate-pop font-display font-bold text-lg text-[#4C7A5C] flex items-center gap-2">
                        <Check className="w-5 h-5" /> Awesome! You spelled {activeCustom}!
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        {customTiles.map((tile) => (
                          <button
                            key={tile.id}
                            onClick={() => handleTapCustomTile(tile)}
                            className={`wood-btn w-15 h-15 rounded-2xl bg-[#F3DFB9] border-2 border-[#E0C79B] text-[#4E3B28] font-literacy font-bold text-3xl cursor-pointer ${
                              wrongTile === tile.id ? 'animate-shake bg-[#F2D5D9] border-[#D87A88]' : ''
                            }`}
                          >
                            {tile.ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative w-full h-40 rounded-2xl bg-[#FFFDF9] border-2 border-[#DFD3C0] overflow-hidden">
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6">
                        <div className="w-full border-t border-[#D8E5EE] mb-7" />
                        <div className="w-full border-t-2 border-dashed border-[#E8C5CB] mb-7" />
                        <div className="w-full border-t-2 border-[#B8D0DF]" />
                      </div>
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="font-literacy font-bold text-6xl text-[#3D322A]/16">
                          {activeCustom}
                        </span>
                      </div>
                      <canvas
                        ref={canvasRef}
                        width={720}
                        height={200}
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          isDrawingRef.current = true;
                          lastPtRef.current = getPt(e);
                        }}
                        onPointerMove={(e) => {
                          if (!isDrawingRef.current || !lastPtRef.current) return;
                          const pt = getPt(e);
                          const ctx = canvasRef.current?.getContext('2d');
                          if (ctx) {
                            ctx.beginPath();
                            ctx.strokeStyle = '#3D322A';
                            ctx.lineWidth = 8;
                            ctx.lineCap = 'round';
                            ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
                            ctx.lineTo(pt.x, pt.y);
                            ctx.stroke();
                          }
                          lastPtRef.current = pt;
                        }}
                        onPointerUp={() => {
                          isDrawingRef.current = false;
                          lastPtRef.current = null;
                        }}
                        onPointerCancel={() => {
                          isDrawingRef.current = false;
                          lastPtRef.current = null;
                        }}
                        className="relative z-10 w-full h-full cursor-crosshair"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={clearCanvas}
                        className="text-xs font-display font-bold text-[#8A7B6E] hover:text-[#3D322A] flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Clear
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-center text-sm font-semibold text-[#9A8B7C] py-4">
                Tap any word above to practice spelling or tracing it!
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
