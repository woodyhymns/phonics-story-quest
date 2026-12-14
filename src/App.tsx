import React, { useState, useEffect } from 'react';
import {
  Home,
  Star,
  BookHeart,
  Award,
  Sparkles,
  Play,
  Volume2,
  SlidersHorizontal,
  Grid2X2,
  BookOpen,
  Layers,
  MessageSquareHeart,
  BookMarked,
  BookOpenCheck,
} from 'lucide-react';
import { UNITS, PhonicsUnit } from './data/units';
import { Illustration } from './components/Illustrations';
import { WarmupBubbles } from './components/WarmupBubbles';
import { BlendingTrain } from './components/BlendingTrain';
import { WordBuilder } from './components/WordBuilder';
import { MiniBook } from './components/MiniBook';
import { ParentModal } from './components/ParentModal';
import { StickerAlbum } from './components/StickerAlbum';
import { BlendingBoard } from './components/BlendingBoard';
import { FeedbackModal } from './components/FeedbackModal';
import { PracticeWordsModal } from './components/PracticeWordsModal';
import { RazCompanionModal } from './components/RazCompanionModal';
import { stopCurrentSpeech, playPopSfx } from './utils/audio';

type Stage = 0 | 1 | 2 | 3;

interface ProgressState {
  completedStages: Record<string, Stage[]>;
  stickers: string[];
  tappedWords?: string[];
}

const STORAGE_KEY = 'phonics_adventure_progress_v1';

const STAGE_ITEMS = [
  { id: 0 as Stage, name: 'Sounds', Icon: Volume2 },
  { id: 1 as Stage, name: 'Blend', Icon: SlidersHorizontal },
  { id: 2 as Stage, name: 'Spell', Icon: Grid2X2 },
  { id: 3 as Stage, name: 'Book', Icon: BookOpen },
];

const UNIT_ACCENTS: Record<string, { badge: string; btn: string }> = {
  'unit-1': { badge: 'bg-[#D97757]', btn: 'bg-[#D97757]' },
  'unit-2': { badge: 'bg-[#D87A88]', btn: 'bg-[#D87A88]' },
  'unit-3': { badge: 'bg-[#6395B8]', btn: 'bg-[#6395B8]' },
  'unit-4': { badge: 'bg-[#6B9B7B]', btn: 'bg-[#6B9B7B]' },
  'unit-5': { badge: 'bg-[#5B8FA8]', btn: 'bg-[#5B8FA8]' },
  'unit-6': { badge: 'bg-[#C97B8B]', btn: 'bg-[#C97B8B]' },
  'unit-7': { badge: 'bg-[#D99B3B]', btn: 'bg-[#D99B3B]' },
  'unit-8': { badge: 'bg-[#8E74A8]', btn: 'bg-[#8E74A8]' },
};

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { completedStages: {}, stickers: [] };
}

export function App() {
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  const [activeUnit, setActiveUnit] = useState<PhonicsUnit | null>(null);
  const [stage, setStage] = useState<Stage>(0);
  const [showParentModal, setShowParentModal] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showBlendingBoard, setShowBlendingBoard] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showPracticeWords, setShowPracticeWords] = useState(false);
  const [showRaz, setShowRaz] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const totalStars = Object.values(progress.completedStages).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const markStageDone = (unitId: string, doneStage: Stage, unlockStickerId?: string) => {
    setProgress((prev) => {
      const existing = prev.completedStages[unitId] ?? [];
      const nextStages = existing.includes(doneStage) ? existing : [...existing, doneStage];
      const nextStickers =
        unlockStickerId && !prev.stickers.includes(unlockStickerId)
          ? [...prev.stickers, unlockStickerId]
          : prev.stickers;
      return {
        completedStages: { ...prev.completedStages, [unitId]: nextStages },
        stickers: nextStickers,
      };
    });
  };

  const handleOpenUnit = (unit: PhonicsUnit) => {
    playPopSfx();
    setActiveUnit(unit);
    setStage(0);
  };

  const handleGoHome = () => {
    stopCurrentSpeech();
    setActiveUnit(null);
  };

  const handleStageComplete = (finishedStage: Stage) => {
    if (!activeUnit) return;
    if (finishedStage < 3) {
      markStageDone(activeUnit.id, finishedStage);
      setStage((finishedStage + 1) as Stage);
    } else {
      markStageDone(activeUnit.id, 3, activeUnit.stickerId);
      setActiveUnit(null);
    }
  };

  const handleResetProgress = () => {
    setProgress({ completedStages: {}, stickers: [], tappedWords: [] });
  };

  const handleRecordTappedWord = (word: string) => {
    setProgress((prev) => {
      const list = prev.tappedWords ?? [];
      if (list.includes(word)) return prev;
      return { ...prev, tappedWords: [word, ...list].slice(0, 24) };
    });
  };

  const handleRemoveTappedWord = (word: string) => {
    setProgress((prev) => ({
      ...prev,
      tappedWords: (prev.tappedWords ?? []).filter((w) => w !== word),
    }));
  };

  const tappedWords = progress.tappedWords ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <header className="w-full px-2.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 bg-[#FFFDF9]/90 backdrop-blur-md border-b border-[#EAE0D0] sticky top-0 z-30">
        <div className="flex items-center gap-2 shrink-0">
          {activeUnit ? (
            <button
              onClick={handleGoHome}
              className="wood-btn bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#5C4E43] font-display font-bold px-3 sm:px-4 py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer"
              aria-label="Map"
            >
              <Home className="w-5 h-5" />
              <span className="hidden sm:inline">Map</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#D97757] flex items-center justify-center text-[#FFFDF9] font-display font-bold text-xl shadow-xs">
                Aa
              </div>
              <div>
                <h1 className="font-display font-bold text-lg sm:text-xl text-[#3D322A] leading-tight">
                  Phonics Story Quest
                </h1>
                <p className="text-xs font-semibold text-[#9A8B7C] hidden sm:block">
                  Sound it out · Read your story
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Center: Stage Stepper */}
        {activeUnit && (
          <div className="hidden md:flex items-center gap-1.5 bg-[#FAF5EC] px-2.5 py-1.5 rounded-2xl border border-[#EAE0D0]">
            {STAGE_ITEMS.map(({ id, name, Icon }) => {
              const isCurrent = stage === id;
              const isDone = (progress.completedStages[activeUnit.id] ?? []).includes(id);
              return (
                <button
                  key={id}
                  onClick={() => {
                    stopCurrentSpeech();
                    setStage(id);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#D97757] text-[#FFFDF9] shadow-xs'
                      : isDone
                      ? 'bg-[#E8F3EC] text-[#4C7A5C]'
                      : 'text-[#8A7B6E] hover:bg-[#F3ECE0]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            onClick={() => {
              stopCurrentSpeech();
              setShowRaz(true);
            }}
            className="wood-btn bg-[#E8F3EC] hover:bg-[#D6EAD9] text-[#4C7A5C] font-display font-bold px-2.5 sm:px-3 py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-sm"
            title="RAZ Companion"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span className="hidden sm:inline">RAZ</span>
          </button>

          <button
            onClick={() => {
              stopCurrentSpeech();
              setShowPracticeWords(true);
            }}
            className="wood-btn bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#5C4E43] font-display font-bold px-2.5 sm:px-3 py-2 rounded-2xl border border-[#EAE0D0] flex items-center gap-1.5 cursor-pointer text-sm"
            title="My Practice Words"
          >
            <BookMarked className="w-4 h-4 text-[#6395B8]" />
            <span className="hidden lg:inline">Words</span>
            {tappedWords.length > 0 && (
              <span className="bg-[#6395B8] text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                {tappedWords.length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              stopCurrentSpeech();
              setShowBlendingBoard(true);
            }}
            className="wood-btn bg-[#EBF3F8] hover:bg-[#DCEAF4] text-[#446D8A] font-display font-bold px-2.5 sm:px-3.5 py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-sm"
            title="Blending Board"
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">Board</span>
          </button>

          <div className="flex items-center gap-1 bg-[#FAF0DC] px-2.5 sm:px-3.5 py-2 rounded-2xl border border-[#EED9B0]">
            <Star className="w-4 h-4 text-[#E6A93B] fill-[#E6A93B]" />
            <span className="font-display font-bold text-[#8A611C] text-sm">{totalStars}</span>
          </div>

          <button
            onClick={() => setShowStickers(true)}
            className="wood-btn bg-[#FBF0F2] hover:bg-[#F5E0E4] text-[#B85A69] font-display font-bold px-2.5 sm:px-3.5 py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-sm"
          >
            <Award className="w-4 h-4" />
            <span className="hidden sm:inline">Meadow</span>
            <span className="bg-[#D87A88] text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
              {progress.stickers.length}/{UNITS.length}
            </span>
          </button>

          <button
            onClick={() => setShowParentModal(true)}
            className="bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#6E6054] font-display font-bold px-2.5 sm:px-3 py-2 rounded-2xl flex items-center gap-1.5 text-sm cursor-pointer"
            title="Parent Guide"
          >
            <BookHeart className="w-4 h-4 text-[#D97757]" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            onClick={() => setShowFeedback(true)}
            className="bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#6E6054] font-display font-bold px-2.5 sm:px-3 py-2 rounded-2xl flex items-center gap-1.5 text-sm cursor-pointer"
            title="Share Feedback"
            aria-label="Feedback"
          >
            <MessageSquareHeart className="w-4 h-4 text-[#6B9B7B]" />
            <span className="hidden lg:inline">Feedback</span>
          </button>
        </div>
      </header>

      {/* Mobile Stage Stepper */}
      {activeUnit && (
        <div className="flex md:hidden items-center justify-center gap-1.5 px-3 py-2 bg-[#FFFDF9]/75 border-b border-[#EAE0D0] overflow-x-auto">
          {STAGE_ITEMS.map(({ id, name, Icon }) => {
            const isCurrent = stage === id;
            const isDone = (progress.completedStages[activeUnit.id] ?? []).includes(id);
            return (
              <button
                key={id}
                onClick={() => {
                  stopCurrentSpeech();
                  setStage(id);
                }}
                className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  isCurrent
                    ? 'bg-[#D97757] text-white'
                    : isDone
                    ? 'bg-[#E8F3EC] text-[#4C7A5C]'
                    : 'bg-[#FAF5EC] text-[#8A7B6E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center py-4 sm:py-6">
        {!activeUnit ? (
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col gap-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-2 bg-[#FFFDF9] px-4 py-1.5 rounded-full border border-[#EAE0D0] text-[#8A7B6E] font-display font-semibold text-sm">
                <Sparkles className="w-4 h-4 text-[#E6A93B]" />
                8 Illustrated Storybooks · CVC to Bossy R
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[#3D322A]">
                Choose Your Story
              </h2>
            </div>

            {/* Two Wooden Montessori Bookshelf Rows (4 Books per Shelf) */}
            {[UNITS.slice(0, 4), UNITS.slice(4, 8)].map((shelfUnits, shelfIdx) => (
              <div key={shelfIdx} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A8B7C]">
                    {shelfIdx === 0 ? 'Shelf 1 · First Readers (CVC & CCVC)' : 'Shelf 2 · Growing Readers (Digraphs to Bossy R)'}
                  </span>
                  <span className="text-xs font-semibold text-[#B0A293]">6 pages each</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {shelfUnits.map((unit) => {
                    const doneCount = (progress.completedStages[unit.id] ?? []).length;
                    const hasSticker = progress.stickers.includes(unit.stickerId);
                    const accent = UNIT_ACCENTS[unit.id] ?? { badge: 'bg-[#D97757]', btn: 'bg-[#D97757]' };

                    return (
                      <button
                        key={unit.id}
                        onClick={() => handleOpenUnit(unit)}
                        className="group relative text-left storybook-card rounded-r-[1.75rem] rounded-l-xl pl-5 pr-4 py-4 hover:-translate-y-1.5 transition-all flex flex-col justify-between gap-3 cursor-pointer overflow-hidden"
                      >
                        {/* Hardcover colored book spine */}
                        <div className={`book-spine absolute top-0 bottom-0 left-0 w-3 ${accent.badge}`} />

                        <div>
                          <div className="flex items-center justify-between mb-2.5">
                            <span
                              className={`${accent.badge} text-[#FFFDF9] text-[11px] font-display font-bold px-2.5 py-0.5 rounded-full`}
                            >
                              {unit.levelTag} · {unit.focusBadge}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {[0, 1, 2, 3].map((i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${
                                    i < doneCount
                                      ? 'text-[#E6A93B] fill-[#E6A93B]'
                                      : 'text-[#EAE0D0] fill-[#EAE0D0]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Hand-painted Gouache Cover */}
                          <div className="w-full aspect-square bg-[#FAF5EC] rounded-2xl overflow-hidden mb-3 border border-[#EAE0D0]">
                            <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
                              <Illustration name={unit.mascot} className="w-full h-full" />
                            </div>
                          </div>

                          <h3 className="text-xl font-display font-bold text-[#3D322A] leading-snug">
                            {unit.title}
                          </h3>
                          <p className="text-xs font-semibold text-[#7A6B5E] mt-1 leading-relaxed">
                            {unit.storyHook}
                          </p>
                        </div>

                        <div
                          className={`wood-btn w-full py-2.5 rounded-2xl ${accent.btn} text-[#FFFDF9] font-display font-bold text-base flex items-center justify-center gap-2`}
                        >
                          <Play className="w-4 h-4 fill-[#FFFDF9]" />
                          {hasSticker ? 'Read Again' : 'Start'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Warm Wooden Bookshelf Ledge */}
                <div className="wooden-shelf hidden lg:block w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full h-full flex-1">
            {stage === 0 && (
              <WarmupBubbles
                key={`${activeUnit.id}-0`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(0)}
              />
            )}
            {stage === 1 && (
              <BlendingTrain
                key={`${activeUnit.id}-1`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(1)}
              />
            )}
            {stage === 2 && (
              <WordBuilder
                key={`${activeUnit.id}-2`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(2)}
              />
            )}
            {stage === 3 && (
              <MiniBook
                key={`${activeUnit.id}-3`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(3)}
                onWordTapped={handleRecordTappedWord}
              />
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {showParentModal && (
        <ParentModal
          unit={activeUnit}
          onClose={() => setShowParentModal(false)}
          onResetProgress={handleResetProgress}
        />
      )}
      {showStickers && (
        <StickerAlbum
          unlockedStickers={progress.stickers}
          onClose={() => setShowStickers(false)}
        />
      )}
      {showBlendingBoard && (
        <BlendingBoard onClose={() => setShowBlendingBoard(false)} />
      )}
      {showFeedback && (
        <FeedbackModal
          unit={activeUnit}
          stageName={activeUnit ? STAGE_ITEMS[stage]?.name ?? null : null}
          onClose={() => setShowFeedback(false)}
        />
      )}
      {showPracticeWords && (
        <PracticeWordsModal
          words={tappedWords}
          onRemoveWord={handleRemoveTappedWord}
          onClose={() => setShowPracticeWords(false)}
        />
      )}
      {showRaz && (
        <RazCompanionModal onClose={() => setShowRaz(false)} />
      )}
    </div>
  );
}

export default App;
