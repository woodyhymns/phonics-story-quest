import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Volume2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  PenTool,
  Shuffle,
  Eye,
  EyeOff,
  Trash2,
  Award,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PhonicsUnit } from '../data/units';
import { Illustration } from './Illustrations';
import {
  playWord,
  playSentence,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
} from '../utils/audio';

interface Props {
  unit: PhonicsUnit;
  onFinish: () => void;
}

const CRAYON_COLORS = [
  { name: 'Ink', hex: '#3D322A' },
  { name: 'Terracotta', hex: '#D97757' },
  { name: 'Sky', hex: '#6395B8' },
  { name: 'Sage', hex: '#6B9B7B' },
];

function shuffleWithIds(words: string[], seed: number) {
  const items = words.map((text, idx) => ({
    id: `${idx}-${text}`,
    text,
    cleanWord: text.toLowerCase().replace(/[^a-z]/g, ''),
    origIdx: idx,
  }));
  // Deterministic non-identical shuffle per seed so words are ALWAYS scrambled!
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed * 7 + i * 13 + arr[i].text.charCodeAt(0)) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((item, i) => item.origIdx === i)) {
    arr.push(arr.shift()!);
  }
  return arr;
}

export const StoryStudio: React.FC<Props> = ({ unit, onFinish }) => {
  const [mode, setMode] = useState<'scramble' | 'write'>('scramble');
  const [pageIdx, setPageIdx] = useState(0);

  // Scramble state
  const page = unit.story[pageIdx];
  const targetTokens = page.tokens;
  const scrambled = useMemo(
    () => shuffleWithIds(targetTokens.map((t) => t.text), pageIdx + unit.number * 11),
    [targetTokens, pageIdx, unit.number]
  );

  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [solved, setSolved] = useState(false);
  const [hasPracticed, setHasPracticed] = useState(false);

  // Handwriting Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [penColor, setPenColor] = useState(CRAYON_COLORS[0].hex);
  const [showTraceGuide, setShowTraceGuide] = useState(true);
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

  const goToPage = (nextIdx: number) => {
    clearTimers();
    setPageIdx(nextIdx);
    setPlacedIds([]);
    setWrongId(null);
    setMisses(0);
    setSolved(false);
    clearCanvas();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    setHasPracticed(true);
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.fillStyle = penColor;
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPtRef.current) return;
    const pt = getCanvasPoint(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleTapScrambled = (item: { id: string; text: string; cleanWord: string }) => {
    if (solved || placedIds.includes(item.id)) return;
    const nextIdx = placedIds.length;
    const expectedText = targetTokens[nextIdx].text;

    if (item.text === expectedText) {
      playPopSfx();
      playWord(item.cleanWord);
      const nextPlaced = [...placedIds, item.id];
      setPlacedIds(nextPlaced);
      setMisses(0);
      setWrongId(null);

      if (nextPlaced.length === targetTokens.length) {
        setSolved(true);
        setHasPracticed(true);
        const solvedPageId = page.id;
        const solvedSentence = page.sentence;
        scheduleTimer(() => {
          playSuccessSfx();
          scheduleTimer(() => playSentence(solvedPageId, solvedSentence), 260);
        }, 280);
      }
    } else {
      playGentleTryAgainSfx();
      setWrongId(item.id);
      setMisses((m) => m + 1);
      scheduleTimer(() => setWrongId(null), 420);
    }
  };

  const expectedText =
    placedIds.length < targetTokens.length ? targetTokens[placedIds.length].text : null;

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-5xl mx-auto px-4 py-2 gap-3.5">
      {/* Studio Header + Mode Tabs */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 storybook-card rounded-3xl px-5 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('scramble')}
            className={`px-4 py-2 rounded-2xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'scramble'
                ? 'bg-[#D97757] text-[#FFFDF9] shadow-xs'
                : 'bg-[#FAF5EC] text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            Build Sentence
          </button>
          <button
            onClick={() => setMode('write')}
            className={`px-4 py-2 rounded-2xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'write'
                ? 'bg-[#6395B8] text-[#FFFDF9] shadow-xs'
                : 'bg-[#FAF5EC] text-[#6E6054] hover:bg-[#F3ECE0]'
            }`}
          >
            <PenTool className="w-4 h-4" />
            Write It
          </button>
        </div>

        {/* Switch between the 6 story sentences */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => goToPage((pageIdx - 1 + unit.story.length) % unit.story.length)}
            className="p-2 rounded-xl bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#6E6054] cursor-pointer"
            aria-label="Previous sentence"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display font-bold text-sm text-[#6E6054] whitespace-nowrap">
            Page {pageIdx + 1} / {unit.story.length}
          </span>
          <button
            onClick={() => goToPage((pageIdx + 1) % unit.story.length)}
            className="p-2 rounded-xl bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#6E6054] cursor-pointer"
            aria-label="Next sentence"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onFinish}
          className={`wood-btn px-5 py-2 rounded-2xl font-display font-bold text-sm sm:text-base flex items-center gap-1.5 cursor-pointer transition-all ${
            hasPracticed
              ? 'bg-[#6B9B7B] text-[#FFFDF9] animate-hint-glow'
              : 'bg-[#F3ECE0] text-[#6E6054] hover:bg-[#EAE0D0]'
          }`}
        >
          <Award className="w-4 h-4" />
          {hasPracticed ? 'Collect Sticker!' : 'Skip to Sticker'}
        </button>
      </div>

      {/* Main Studio Card */}
      <div className="w-full flex-1 storybook-card rounded-[2.25rem] p-5 sm:p-6 flex flex-col justify-between gap-4">
        {/* Story Scene Preview + Listen Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <div className="w-44 sm:w-52 rounded-2xl overflow-hidden border-2 border-[#EAE0D0] bg-[#FAF5EC] shrink-0">
            <Illustration name={page.scene} className="w-full aspect-16/10" />
          </div>
          <div className="flex flex-col items-center sm:items-start gap-2 text-center sm:text-left">
            <h3 className="text-lg sm:text-xl font-display font-bold text-[#3D322A]">
              {mode === 'scramble'
                ? 'Put the story words in order!'
                : 'Trace or write the story sentence!'}
            </h3>
            <button
              onClick={() => playSentence(page.id, page.sentence)}
              className="wood-btn px-5 py-2 rounded-2xl bg-[#6395B8] text-[#FFFDF9] font-display font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
              Hear Sentence
            </button>
          </div>
        </div>

        {mode === 'scramble' ? (
          /* Mode 1: Scrambled Story Sentence Builder */
          <div className="flex-1 flex flex-col items-center justify-center gap-5">
            {/* Answer Strip */}
            <div className="w-full min-h-20 bg-[#FAF5EC] rounded-3xl border-2 border-dashed border-[#DFD3C0] p-4 flex flex-wrap items-center justify-center gap-2.5">
              {placedIds.length === 0 ? (
                <span className="text-[#B0A293] font-display font-semibold text-base">
                  Tap the word tiles below in order...
                </span>
              ) : (
                placedIds.map((id) => {
                  const found = scrambled.find((s) => s.id === id);
                  if (!found) return null;
                  return (
                    <span
                      key={id}
                      className="animate-pop px-4 py-2 rounded-2xl bg-[#6B9B7B] text-[#FFFDF9] font-literacy font-bold text-2xl sm:text-3xl shadow-xs"
                    >
                      {found.text}
                    </span>
                  );
                })
              )}
            </div>

            {solved && (
              <div className="animate-pop flex flex-wrap items-center justify-center gap-2 text-[#4C7A5C] font-display font-bold text-xl">
                <CheckCircle2 className="w-6 h-6 text-[#6B9B7B]" />
                Awesome sentence!
                {pageIdx + 1 < unit.story.length ? (
                  <button
                    onClick={() => goToPage(pageIdx + 1)}
                    className="ml-2 px-4 py-1.5 rounded-2xl bg-[#D97757] text-[#FFFDF9] text-sm cursor-pointer"
                  >
                    Try Next Page
                  </button>
                ) : (
                  <button
                    onClick={onFinish}
                    className="ml-2 px-4 py-1.5 rounded-2xl bg-[#6B9B7B] text-[#FFFDF9] text-sm cursor-pointer"
                  >
                    Collect Sticker!
                  </button>
                )}
              </div>
            )}

            {/* Scrambled Word Tiles */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {scrambled.map((item) => {
                const used = placedIds.includes(item.id);
                const isHint = misses >= 2 && !used && item.text === expectedText && !solved;
                const isWrong = wrongId === item.id;

                return (
                  <button
                    key={item.id}
                    disabled={used}
                    onClick={() => handleTapScrambled(item)}
                    className={`wood-btn px-5 py-2.5 rounded-2xl font-literacy font-bold text-2xl sm:text-3xl border-2 transition-all ${
                      used
                        ? 'opacity-25 scale-95 bg-[#EAE0D0] border-[#DFD3C0] text-[#9A8B7C] cursor-default'
                        : 'bg-[#F3DFB9] border-[#E0C79B] text-[#4E3B28] cursor-pointer hover:-translate-y-0.5'
                    } ${isHint ? 'animate-hint-glow ring-4 ring-[#E6A93B]' : ''} ${
                      isWrong ? 'animate-shake bg-[#F2D5D9] border-[#D87A88]' : ''
                    }`}
                  >
                    {item.text}
                  </button>
                );
              })}
            </div>

            {!solved && placedIds.length > 0 && (
              <button
                onClick={() => {
                  setPlacedIds([]);
                  setMisses(0);
                }}
                className="text-xs font-display font-bold text-[#9A8B7C] hover:text-[#3D322A] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Words
              </button>
            )}
          </div>
        ) : (
          /* Mode 2: Primary-Grade Lined Handwriting Pad with Trace Guide */
          <div className="flex-1 flex flex-col gap-3">
            {/* Crayon Palette & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {CRAYON_COLORS.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setPenColor(c.hex)}
                    aria-label={`${c.name} crayon`}
                    style={{ backgroundColor: c.hex }}
                    className={`w-8 h-8 rounded-full border-3 cursor-pointer transition-transform ${
                      penColor === c.hex
                        ? 'scale-115 border-[#E6A93B] ring-2 ring-[#E6A93B]/40'
                        : 'border-[#FFFDF9] shadow-xs'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowTraceGuide((v) => !v)}
                  className={`px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs flex items-center gap-1.5 border cursor-pointer ${
                    showTraceGuide
                      ? 'bg-[#F5F0FA] text-[#7D649C] border-[#DDD2EB]'
                      : 'bg-[#FAF5EC] text-[#8A7B6E] border-[#EAE0D0]'
                  }`}
                >
                  {showTraceGuide ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {showTraceGuide ? 'Trace Guide: ON' : 'Trace Guide: OFF'}
                </button>
                <button
                  onClick={clearCanvas}
                  className="px-3.5 py-1.5 rounded-2xl bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#6E6054] font-display font-bold text-xs border border-[#EAE0D0] flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Clear
                </button>
              </div>
            </div>

            {/* Ruled Primary-School Writing Sheet + Touch Canvas */}
            <div className="relative w-full h-52 sm:h-60 rounded-3xl bg-[#FFFDF9] border-2 border-[#DFD3C0] overflow-hidden shadow-inner">
              {/* Primary ruled lines (top line, dashed midline, warm baseline) */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6">
                <div className="w-full border-t border-[#D8E5EE] mb-9" />
                <div className="w-full border-t-2 border-dashed border-[#E8C5CB] mb-9" />
                <div className="w-full border-t-2 border-[#B8D0DF]" />
              </div>

              {/* Optional Faint Traceable Guide Text (auto-scales to stay on 1 baseline inside ruled lines) */}
              {showTraceGuide && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
                  <span
                    className={`font-literacy font-bold text-[#3D322A]/16 tracking-wide text-center leading-none whitespace-nowrap ${
                      page.sentence.length > 40
                        ? 'text-xl sm:text-2xl md:text-3xl'
                        : page.sentence.length > 30
                        ? 'text-2xl sm:text-3xl md:text-4xl'
                        : 'text-3xl sm:text-4xl md:text-5xl'
                    }`}
                  >
                    {page.sentence}
                  </span>
                </div>
              )}

              {/* Interactive Drawing Canvas */}
              <canvas
                ref={canvasRef}
                width={960}
                height={260}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ touchAction: 'none' }}
                className="relative z-10 w-full h-full cursor-crosshair"
              />
            </div>

            <p className="text-center text-xs font-semibold text-[#9A8B7C] flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#E6A93B]" />
              Write with your finger or stylus right on the lines!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
