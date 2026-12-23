import React, { useState, useEffect, Suspense, lazy } from 'react';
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
  Compass,
  Flame,
  Crown,
} from 'lucide-react';
import { UNITS, PhonicsUnit } from './data/units';
import { Illustration, preloadIllustrations } from './components/Illustrations';
import { DailyGoalBanner } from './components/DailyGoalBanner';

const WarmupBubbles = lazy(() =>
  import('./components/WarmupBubbles').then((m) => ({ default: m.WarmupBubbles }))
);
const BlendingTrain = lazy(() =>
  import('./components/BlendingTrain').then((m) => ({ default: m.BlendingTrain }))
);
const WordBuilder = lazy(() =>
  import('./components/WordBuilder').then((m) => ({ default: m.WordBuilder }))
);
const MiniBook = lazy(() =>
  import('./components/MiniBook').then((m) => ({ default: m.MiniBook }))
);
const ParentModal = lazy(() =>
  import('./components/ParentModal').then((m) => ({ default: m.ParentModal }))
);
const StickerAlbum = lazy(() =>
  import('./components/StickerAlbum').then((m) => ({ default: m.StickerAlbum }))
);
const BlendingBoard = lazy(() =>
  import('./components/BlendingBoard').then((m) => ({ default: m.BlendingBoard }))
);
const FeedbackModal = lazy(() =>
  import('./components/FeedbackModal').then((m) => ({ default: m.FeedbackModal }))
);
const PracticeWordsModal = lazy(() =>
  import('./components/PracticeWordsModal').then((m) => ({ default: m.PracticeWordsModal }))
);
const RazCompanionModal = lazy(() =>
  import('./components/RazCompanionModal').then((m) => ({ default: m.RazCompanionModal }))
);
const ChallengeModal = lazy(() =>
  import('./components/ChallengeModal').then((m) => ({ default: m.ChallengeModal }))
);
const ProfileModal = lazy(() =>
  import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal }))
);
const ProgressMapModal = lazy(() =>
  import('./components/ProgressMapModal').then((m) => ({ default: m.ProgressMapModal }))
);
import {
  loadProfilesStore,
  saveProfilesStore,
  getProgressStorageKey,
  getRazMasteredStorageKey,
  getRazCustomStorageKey,
  getRazMetaStorageKey,
  getProfileStreak,
  recordReadingActivity,
  ProfilesStore,
} from './data/profiles';
import { stopCurrentSpeech, playPopSfx, prefetchUnitAudio } from './utils/audio';

type Stage = 0 | 1 | 2 | 3;

interface ProgressState {
  completedStages: Record<string, Stage[]>;
  stickers: string[];
  tappedWords?: string[];
  tappedWordsMeta?: Record<string, { present: boolean; updatedAt: number }>;
  meadowGear?: Record<string, string>;
  meadowGearMeta?: Record<string, { accessoryId: string | null; updatedAt: number }>;
}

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
  'unit-9': { badge: 'bg-[#5A92B5]', btn: 'bg-[#5A92B5]' },
  'unit-10': { badge: 'bg-[#598769]', btn: 'bg-[#598769]' },
  'unit-11': { badge: 'bg-[#C96B84]', btn: 'bg-[#C96B84]' },
  'unit-12': { badge: 'bg-[#C48B3B]', btn: 'bg-[#C48B3B]' },
  'unit-13': { badge: 'bg-[#5B6FA8]', btn: 'bg-[#5B6FA8]' },
  'unit-14': { badge: 'bg-[#4C9B8A]', btn: 'bg-[#4C9B8A]' },
  'unit-15': { badge: 'bg-[#C96F4B]', btn: 'bg-[#C96F4B]' },
  'unit-16': { badge: 'bg-[#5A8B68]', btn: 'bg-[#5A8B68]' },
  'unit-17': { badge: 'bg-[#5E93B2]', btn: 'bg-[#5E93B2]' },
  'unit-18': { badge: 'bg-[#3D7A9E]', btn: 'bg-[#3D7A9E]' },
  'unit-19': { badge: 'bg-[#C56E85]', btn: 'bg-[#C56E85]' },
  'unit-20': { badge: 'bg-[#C97648]', btn: 'bg-[#C97648]' },
};

function loadProgress(profileId: string): ProgressState {
  try {
    const raw = localStorage.getItem(getProgressStorageKey(profileId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          completedStages:
            parsed.completedStages && typeof parsed.completedStages === 'object'
              ? parsed.completedStages
              : {},
          stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
          tappedWords: Array.isArray(parsed.tappedWords) ? parsed.tappedWords : [],
          tappedWordsMeta:
            parsed.tappedWordsMeta && typeof parsed.tappedWordsMeta === 'object'
              ? parsed.tappedWordsMeta
              : {},
          meadowGear:
            parsed.meadowGear && typeof parsed.meadowGear === 'object'
              ? parsed.meadowGear
              : {},
          meadowGearMeta:
            parsed.meadowGearMeta && typeof parsed.meadowGearMeta === 'object'
              ? parsed.meadowGearMeta
              : {},
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    completedStages: {},
    stickers: [],
    tappedWords: [],
    tappedWordsMeta: {},
    meadowGear: {},
    meadowGearMeta: {},
  };
}

export function App() {
  const [profilesStore, setProfilesStore] = useState<ProfilesStore>(loadProfilesStore);
  const activeProfile =
    profilesStore.profiles.find((p) => p.id === profilesStore.activeId) ??
    profilesStore.profiles[0];

  const [progressEntry, setProgressEntry] = useState<{
    profileId: string;
    data: ProgressState;
  }>(() => ({
    profileId: activeProfile.id,
    data: loadProgress(activeProfile.id),
  }));
  const progress = progressEntry.data;
  const setProgress = (
    updater: ProgressState | ((prev: ProgressState) => ProgressState),
    targetProfileId: string = activeProfile.id
  ) => {
    setProgressEntry((prev) => ({
      profileId: targetProfileId,
      data: typeof updater === 'function' ? updater(prev.data) : updater,
    }));
  };
  const [activeUnit, setActiveUnit] = useState<PhonicsUnit | null>(null);
  const [stage, setStage] = useState<Stage>(0);
  const [showParentModal, setShowParentModal] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showBlendingBoard, setShowBlendingBoard] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showPracticeWords, setShowPracticeWords] = useState(false);
  const [showRaz, setShowRaz] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);
  const [showProfiles, setShowProfiles] = useState(false);
  const [showPassport, setShowPassport] = useState(false);
  const [shelfFilter, setShelfFilter] = useState<string>('all');
  const [streakDays, setStreakDays] = useState<number>(() =>
    getProfileStreak(activeProfile.id).streakDays
  );
  const bgShellRef = React.useRef<HTMLDivElement | null>(null);

  const anyModalOpen =
    showParentModal ||
    showStickers ||
    showBlendingBoard ||
    showFeedback ||
    showPracticeWords ||
    showRaz ||
    showChallenge ||
    showProfiles ||
    showPassport;

  useEffect(() => {
    const el = bgShellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) {
      el.inert = anyModalOpen;
    }
  }, [anyModalOpen]);

  useEffect(() => {
    saveProfilesStore(profilesStore);
  }, [profilesStore]);

  useEffect(() => {
    // Structural guard: NEVER persist stale progress belonging to a previous profile
    // into a newly selected profile's localStorage key during switches or async hydration.
    if (progressEntry.profileId !== activeProfile.id) return;
    try {
      localStorage.setItem(
        getProgressStorageKey(activeProfile.id),
        JSON.stringify(progressEntry.data)
      );
    } catch {
      // ignore
    }
  }, [progressEntry, activeProfile.id]);

  const handleSelectProfile = (id: string) => {
    if (id === activeProfile.id) return;
    stopCurrentSpeech();
    setActiveUnit(null);
    setProfilesStore((prev) => ({ ...prev, activeId: id }));
    setProgress(loadProgress(id), id);
    setStreakDays(getProfileStreak(id).streakDays);
  };

  const handleCreateProfile = (name: string, avatar: string) => {
    const id = `p-${Date.now()}`;
    const newProfile = { id, name, avatar };
    stopCurrentSpeech();
    setActiveUnit(null);
    setProfilesStore((prev) => ({
      activeId: id,
      profiles: [...prev.profiles, newProfile],
    }));
    setProgress(
      {
        completedStages: {},
        stickers: [],
        tappedWords: [],
        tappedWordsMeta: {},
        meadowGear: {},
        meadowGearMeta: {},
      },
      id
    );
    setStreakDays(0);
  };

  const handleUpdateProfile = (id: string, name: string, avatar: string) => {
    setProfilesStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === id ? { ...p, name, avatar } : p)),
    }));
  };

  const handleDeleteProfile = (id: string) => {
    if (profilesStore.profiles.length <= 1) return;
    try {
      localStorage.removeItem(getProgressStorageKey(id));
      localStorage.removeItem(getRazMasteredStorageKey(id));
      localStorage.removeItem(getRazCustomStorageKey(id));
      localStorage.removeItem(getRazMetaStorageKey(id));
    } catch {
      // ignore
    }
    const remaining = profilesStore.profiles.filter((p) => p.id !== id);
    const nextActive =
      profilesStore.activeId === id ? remaining[0].id : profilesStore.activeId;
    setProfilesStore({ activeId: nextActive, profiles: remaining });
    if (profilesStore.activeId === id) {
      setActiveUnit(null);
      setProgress(loadProgress(nextActive), nextActive);
      setStreakDays(getProfileStreak(nextActive).streakDays);
    }
  };

  const totalStars = Object.values(progress.completedStages).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const markStageDone = (unitId: string, doneStage: Stage, unlockStickerId?: string) => {
    const updatedStreak = recordReadingActivity(activeProfile.id, `${unitId}:stage-${doneStage}`);
    setStreakDays(updatedStreak.streakDays);
    setProgress((prev) => {
      const existing = prev.completedStages[unitId] ?? [];
      const nextStages = existing.includes(doneStage) ? existing : [...existing, doneStage];
      const nextStickers =
        unlockStickerId && !prev.stickers.includes(unlockStickerId)
          ? [...prev.stickers, unlockStickerId]
          : prev.stickers;
      return {
        ...prev,
        completedStages: { ...prev.completedStages, [unitId]: nextStages },
        stickers: nextStickers,
      };
    });
  };

  const handleOpenUnit = (unit: PhonicsUnit) => {
    playPopSfx();
    const done = progress.completedStages[unit.id] ?? [];
    const nextStage: Stage = ([0, 1, 2, 3] as Stage[]).find((s) => !done.includes(s)) ?? 0;
    setActiveUnit(unit);
    setStage(nextStage);
    prefetchUnitAudio({
      phonemes: unit.phonemes.map((p) => p.soundKey ?? p.letter),
      words: [
        ...unit.words.map((w) => w.word),
        ...unit.heartWords.map((hw) => hw.word),
      ],
      sentences: unit.story.map((p) => p.id),
    });
    if (typeof window !== 'undefined' && window.history?.pushState) {
      window.history.pushState({ unitId: unit.id }, '');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showParentModal) setShowParentModal(false);
      else if (showStickers) setShowStickers(false);
      else if (showBlendingBoard) setShowBlendingBoard(false);
      else if (showFeedback) setShowFeedback(false);
      else if (showPracticeWords) setShowPracticeWords(false);
      else if (showRaz) setShowRaz(false);
      else if (showChallenge) setShowChallenge(false);
      else if (showProfiles) setShowProfiles(false);
      else if (showPassport) setShowPassport(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showParentModal, showStickers, showBlendingBoard, showFeedback, showPracticeWords, showRaz, showChallenge, showProfiles, showPassport]);

  useEffect(() => {
    if (!activeUnit) return;
    preloadIllustrations([
      activeUnit.mascot,
      ...activeUnit.words.map((w) => w.illustration),
      ...activeUnit.story.map((p) => p.scene),
    ]);
  }, [activeUnit]);

  useEffect(() => {
    const onPopState = () => {
      if (activeUnit) {
        stopCurrentSpeech();
        setActiveUnit(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeUnit]);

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

  const handleStageSkip = (skippedStage: Stage) => {
    if (!activeUnit) return;
    stopCurrentSpeech();
    if (skippedStage < 3) {
      setStage((skippedStage + 1) as Stage);
    } else {
      setActiveUnit(null);
    }
  };

  const handleResetProgress = () => {
    setProgress({
      completedStages: {},
      stickers: [],
      tappedWords: [],
      tappedWordsMeta: {},
      meadowGear: {},
      meadowGearMeta: {},
    });
  };

  const handleEquipAccessory = (stickerId: string, accessoryId: string | null) => {
    const now = Date.now();
    setProgress((prev) => {
      const nextGear = { ...(prev.meadowGear ?? {}) };
      if (accessoryId) nextGear[stickerId] = accessoryId;
      else delete nextGear[stickerId];
      const nextGearMeta = {
        ...(prev.meadowGearMeta ?? {}),
        [stickerId]: { accessoryId, updatedAt: now },
      };
      return { ...prev, meadowGear: nextGear, meadowGearMeta: nextGearMeta };
    });
  };

  const handleRecordTappedWord = (word: string) => {
    const now = Date.now();
    setProgress((prev) => {
      const list = prev.tappedWords ?? [];
      const nextMeta = {
        ...(prev.tappedWordsMeta ?? {}),
        [word]: { present: true, updatedAt: now },
      };
      if (list.includes(word)) {
        return { ...prev, tappedWordsMeta: nextMeta };
      }
      return {
        ...prev,
        tappedWords: [word, ...list].slice(0, 24),
        tappedWordsMeta: nextMeta,
      };
    });
  };

  const handleRemoveTappedWord = (word: string) => {
    const now = Date.now();
    setProgress((prev) => ({
      ...prev,
      tappedWords: (prev.tappedWords ?? []).filter((w) => w !== word),
      tappedWordsMeta: {
        ...(prev.tappedWordsMeta ?? {}),
        [word]: { present: false, updatedAt: now },
      },
    }));
  };

  const tappedWords = progress.tappedWords ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      <div ref={bgShellRef} className="min-h-screen flex flex-col flex-1">
      {/* Top Navigation Bar: Full tools on Home (wrap-safe on 390px); Clean focus mode inside lessons! */}
      <header className="w-full px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9]/92 backdrop-blur-md border-b border-[#EAE0D0] sticky top-0 z-30">
        <div className="flex items-center gap-2 shrink-0">
          {activeUnit ? (
            <button
              onClick={handleGoHome}
              className="wood-btn bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#5C4E43] font-display font-bold px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-sm sm:text-base"
              aria-label="Map"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Map</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#D97757] flex items-center justify-center text-[#FFFDF9] font-display font-bold text-lg sm:text-xl shadow-xs">
                Aa
              </div>
              <div>
                <h1 className="font-display font-bold text-base sm:text-xl text-[#3D322A] leading-tight">
                  Phonics Story Quest
                </h1>
                <p className="text-xs font-semibold text-[#9A8B7C] hidden xl:block">
                  Sound it out · Read your story
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Inside a lesson: ONLY show 4-step Stage Stepper + Stars (zero clutter!) */}
        {activeUnit ? (
          <>
            <div className="flex items-center gap-1 bg-[#FAF5EC] px-2 py-1 rounded-2xl border border-[#EAE0D0]">
              {STAGE_ITEMS.map(({ id, name, Icon }) => {
                const isCurrent = stage === id;
                const isDone = (progress.completedStages[activeUnit.id] ?? []).includes(id);
                return (
                  <button
                    key={id}
                    aria-label={name}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => {
                      stopCurrentSpeech();
                      setStage(id);
                    }}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-1 transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-[#D97757] text-[#FFFDF9] shadow-xs'
                        : isDone
                        ? 'bg-[#E8F3EC] text-[#4C7A5C]'
                        : 'text-[#8A7B6E] hover:bg-[#F3ECE0]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="hidden xs:inline sm:inline">{name}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  stopCurrentSpeech();
                  setShowParentModal(true);
                }}
                className="hidden sm:flex items-center justify-center bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#D97757] p-2 rounded-2xl cursor-pointer"
                title={`Parent Tip: ${activeUnit.title}`}
                aria-label="Unit Parent Tip"
              >
                <BookHeart className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1 bg-[#FAF0DC] px-3 py-1.5 rounded-2xl border border-[#EED9B0]">
                <Star className="w-4 h-4 text-[#E6A93B] fill-[#E6A93B]" />
                <span className="font-display font-bold text-[#8A611C] text-sm">{totalStars}</span>
              </div>
            </div>
          </>
        ) : (
          /* Home Bookshelf Controls — visual stratification: Kid-Primary vs Tools/Grown-Ups */
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {/* Kid-Primary Tier: Reader Profile + Stars + Story Meadow */}
            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowProfiles(true);
              }}
              className="wood-btn bg-[#FFFDF9] hover:bg-[#FAF5EC] text-[#3D322A] font-display font-bold pl-1.5 pr-2.5 py-1 rounded-2xl border border-[#EAE0D0] flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm"
              title="Switch Reader Profile"
              aria-label="Reader Profile"
            >
              <div className="w-6 h-6 rounded-xl overflow-hidden border border-[#EAE0D0] shrink-0">
                <Illustration name={activeProfile.avatar} className="w-full h-full" />
              </div>
              <span className="max-w-20 truncate">{activeProfile.name}</span>
              {streakDays > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#D97757]">
                  <Flame className="w-3.5 h-3.5 fill-[#D97757]" />
                  {streakDays}
                </span>
              )}
            </button>

            <div className="flex items-center gap-1 bg-[#FAF0DC] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border border-[#EED9B0]">
              <Star className="w-4 h-4 text-[#E6A93B] fill-[#E6A93B]" />
              <span className="font-display font-bold text-[#8A611C] text-xs sm:text-sm">{totalStars}</span>
            </div>

            <button
              onClick={() => setShowStickers(true)}
              className="wood-btn bg-[#FBF0F2] hover:bg-[#F5E0E4] text-[#B85A69] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1 cursor-pointer text-xs sm:text-sm"
              title="My Story Meadow"
              aria-label="Meadow"
            >
              <Award className="w-4 h-4" />
              <span className="hidden md:inline">Meadow</span>
              <span className="bg-[#D87A88] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                {progress.stickers.length}/{UNITS.length}
              </span>
            </button>

            <span aria-hidden="true" className="hidden md:inline-block h-6 w-px bg-[#E6DAC8] mx-0.5" />

            {/* Learning Tools & Grown-Ups Tier (softer parchment tone) */}
            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowChallenge(true);
              }}
              className="bg-[#F5F0FA] hover:bg-[#EAE1F5] text-[#7D649C] border border-[#E2D6F0] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm transition-colors"
              title="1st Grade Challenge"
              aria-label="Challenge"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Challenge</span>
            </button>

            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowRaz(true);
              }}
              className="bg-[#EDF6F0] hover:bg-[#DCEEE2] text-[#4C7A5C] border border-[#CDE3D5] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm transition-colors"
              title="RAZ Companion"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>RAZ</span>
            </button>

            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowPracticeWords(true);
              }}
              className="bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#5C4E43] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border border-[#EAE0D0] flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm transition-colors"
              title="My Practice Words"
              aria-label="Words"
            >
              <BookMarked className="w-4 h-4 text-[#6395B8]" />
              <span className="hidden xl:inline">Words</span>
              {tappedWords.length > 0 && (
                <span className="bg-[#6395B8] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                  {tappedWords.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowBlendingBoard(true);
              }}
              className="bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#5C4E43] border border-[#EAE0D0] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm transition-colors"
              title="Blending Board"
              aria-label="Board"
            >
              <Layers className="w-4 h-4 text-[#446D8A]" />
              <span className="hidden xl:inline">Board</span>
            </button>

            <button
              onClick={() => {
                stopCurrentSpeech();
                setShowPassport(true);
              }}
              className="bg-[#FAF5EC] hover:bg-[#F3ECE0] text-[#5C4E43] border border-[#EAE0D0] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm transition-colors"
              title="Reading Passport"
              aria-label="Passport"
            >
              <Compass className="w-4 h-4 text-[#446D8A]" />
              <span className="hidden xl:inline">Passport</span>
            </button>

            <button
              onClick={() => setShowParentModal(true)}
              className="bg-[#FAF5EC]/80 hover:bg-[#EFE7D8] text-[#7A6B5E] border border-[#EAE0D0] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer transition-colors"
              title="Parent Guide"
              aria-label="Guide"
            >
              <BookHeart className="w-4 h-4 text-[#D97757]" />
              <span className="hidden xl:inline">Guide</span>
            </button>

            <button
              onClick={() => setShowFeedback(true)}
              className="bg-[#FAF5EC]/80 hover:bg-[#EFE7D8] text-[#7A6B5E] border border-[#EAE0D0] font-display font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer transition-colors"
              title="Share Feedback"
              aria-label="Feedback"
            >
              <MessageSquareHeart className="w-4 h-4 text-[#6B9B7B]" />
              <span className="hidden xl:inline">Feedback</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center py-4 sm:py-6">
        {!activeUnit ? (
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col gap-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-2 bg-[#FFFDF9] px-4 py-1.5 rounded-full border border-[#EAE0D0] text-[#8A7B6E] font-display font-semibold text-sm">
                <Sparkles className="w-4 h-4 text-[#E6A93B]" />
                20 Illustrated Storybooks · Phonics, Science &amp; World Culture
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[#3D322A]">
                {activeProfile.name !== 'Reader'
                  ? `Hi, ${activeProfile.name}! Choose Your Story`
                  : 'Choose Your Story'}
              </h2>
            </div>

            {/* Daily 3-Step Reading Goal, Streak & My Words Review Banner */}
            <DailyGoalBanner
              profileId={activeProfile.id}
              readerName={activeProfile.name}
              refreshKey={totalStars}
              tappedWordsCount={tappedWords.length}
              onOpenPracticeWords={() => {
                stopCurrentSpeech();
                setShowPracticeWords(true);
              }}
            />

            {/* "Continue Your Adventure" Hero Card — 1 obvious focal CTA for a 6-year-old */}
            {(() => {
              const nextUnit =
                UNITS.find((u) => (progress.completedStages[u.id] ?? []).length < 4) ?? UNITS[0];
              const doneStages = progress.completedStages[nextUnit.id] ?? [];
              const nextStageIdx: Stage = ([0, 1, 2, 3] as Stage[]).find((s) => !doneStages.includes(s)) ?? 0;
              const nextStageLabel = STAGE_ITEMS[nextStageIdx]?.name ?? 'Sounds';
              const heroAccent = UNIT_ACCENTS[nextUnit.id] ?? { badge: 'bg-[#D97757]', btn: 'bg-[#D97757]' };
              return (
                <section
                  aria-label="Continue Your Adventure"
                  className="storybook-card rounded-[2rem] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden"
                >
                  <div className={`book-spine absolute top-0 bottom-0 left-0 w-3 ${heroAccent.badge}`} />
                  <div
                    onClick={() => handleOpenUnit(nextUnit)}
                    className="flex items-center gap-4 min-w-0 w-full sm:w-auto pl-2 cursor-pointer"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#EAE0D0] bg-[#FAF5EC] shrink-0 shadow-xs">
                      <Illustration name={nextUnit.mascot} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#B87D28] bg-[#FAF0DC] border border-[#EED9B0] px-2.5 py-0.5 rounded-full">
                          {doneStages.length > 0 ? 'Continue Your Adventure' : 'Up Next'}
                        </span>
                        <span className={`${heroAccent.badge} text-[#FFFDF9] text-[11px] font-display font-bold px-2.5 py-0.5 rounded-full`}>
                          {nextUnit.levelTag} · {nextUnit.focusBadge}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-display font-bold text-[#3D322A] truncate">
                        {nextUnit.title}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {STAGE_ITEMS.map((st) => {
                          const done = doneStages.includes(st.id);
                          const isCurrent = st.id === nextStageIdx;
                          return (
                            <span
                              key={st.id}
                              className={`text-[11px] font-display font-bold px-2 py-0.5 rounded-full border ${
                                done
                                  ? 'bg-[#E8F3EC] border-[#B7D4C1] text-[#4C7A5C]'
                                  : isCurrent
                                  ? 'bg-[#FAF0DC] border-[#E6A93B] text-[#8A611C]'
                                  : 'bg-[#FAF5EC] border-[#EAE0D0] text-[#9A8B7C]'
                              }`}
                            >
                              {st.name}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-hero-cta="true"
                    onClick={() => handleOpenUnit(nextUnit)}
                    className={`wood-btn shrink-0 w-full sm:w-auto px-7 py-3.5 rounded-2xl ${heroAccent.btn} text-[#FFFDF9] font-display font-bold text-lg flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    <Play className="w-5 h-5 fill-[#FFFDF9]" />
                    {doneStages.length > 0 ? `Continue · ${nextStageLabel}` : 'Start Adventure'}
                  </button>
                </section>
              );
            })()}

            {/* Shelf Filter Pills (default: All 20) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {[
                { id: 'all', label: `All ${UNITS.length}` },
                { id: 'shelf-1', label: 'First Readers' },
                { id: 'shelf-2', label: 'Growing' },
                { id: 'shelf-3', label: 'Science' },
                { id: 'shelf-4', label: 'World' },
                { id: 'shelf-5', label: 'Explorers' },
              ].map((pill) => {
                const active = shelfFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setShelfFilter(pill.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full font-display font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#3D322A] text-[#FFFDF9] border-[#3D322A] shadow-xs'
                        : 'bg-[#FFFDF9] text-[#6E6054] border-[#EAE0D0] hover:border-[#D97757]/60'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Five Wooden Montessori Bookshelf Rows (4 Books per Shelf = 20 Books!) */}
            {[
              { id: 'shelf-1', label: 'Shelf 1 · First Readers (CVC & CCVC)', units: UNITS.slice(0, 4) },
              { id: 'shelf-2', label: 'Shelf 2 · Growing Readers (Digraphs to Bossy R)', units: UNITS.slice(4, 8) },
              {
                id: 'shelf-3',
                label: 'Shelf 3 · Science & Nature (RAZ G/H Bridge)',
                units: UNITS.filter((u) => ['unit-9', 'unit-10', 'unit-13', 'unit-14'].includes(u.id)),
              },
              {
                id: 'shelf-4',
                label: 'Shelf 4 · Around the World · Culture & Geography',
                units: UNITS.filter((u) => ['unit-11', 'unit-12', 'unit-15', 'unit-16'].includes(u.id)),
              },
              {
                id: 'shelf-5',
                label: 'Shelf 5 · Curious Explorers (RAZ H/I Bridge)',
                units: UNITS.filter((u) => ['unit-17', 'unit-18', 'unit-19', 'unit-20'].includes(u.id)),
              },
            ]
              .filter((shelf) => shelfFilter === 'all' || shelfFilter === shelf.id)
              .map((shelf) => {
                const shelfReadCount = shelf.units.filter((u) =>
                  progress.stickers.includes(u.stickerId)
                ).length;
                const shelfComplete = shelfReadCount === shelf.units.length;
                return (
              <div key={shelf.id} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A8B7C]">
                    {shelf.label}
                  </span>
                  {shelfComplete ? (
                    <span className="inline-flex items-center gap-1 bg-[#FAF0DC] border border-[#E6A93B] text-[#8A611C] text-xs font-display font-bold px-2.5 py-0.5 rounded-full">
                      <Crown className="w-3.5 h-3.5 text-[#E6A93B] fill-[#E6A93B]" />
                      Shelf Complete!
                    </span>
                  ) : (
                    <span className="text-xs font-display font-bold text-[#9A8B7C] bg-[#FAF5EC] border border-[#EAE0D0] px-2.5 py-0.5 rounded-full">
                      {shelfReadCount} / {shelf.units.length} Read
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {shelf.units.map((unit) => {
                    const doneCount = (progress.completedStages[unit.id] ?? []).length;
                    const hasSticker = progress.stickers.includes(unit.stickerId);
                    const accent = UNIT_ACCENTS[unit.id] ?? { badge: 'bg-[#D97757]', btn: 'bg-[#D97757]' };

                    return (
                      <button
                        key={unit.id}
                        data-unit-card="true"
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

                          {/* Hand-painted Gouache Cover + Gold Foil Seal when completed */}
                          <div className="relative w-full aspect-square bg-[#FAF5EC] rounded-2xl overflow-hidden mb-3 border border-[#EAE0D0]">
                            <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
                              <Illustration name={unit.mascot} className="w-full h-full" />
                            </div>
                            {hasSticker && (
                              <div
                                title="Completed Book"
                                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-gradient-to-br from-[#F7D774] via-[#E6A93B] to-[#C88622] border-2 border-[#FFFDF9] shadow-md flex items-center justify-center animate-pop"
                              >
                                <Crown className="w-4 h-4 text-[#FFFDF9] fill-[#FFFDF9]" />
                              </div>
                            )}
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
                          {hasSticker ? 'Read Again' : doneCount > 0 ? 'Continue' : 'Start'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Warm Wooden Bookshelf Ledge */}
                <div className="wooden-shelf hidden lg:block w-full" />
              </div>
                );
              })}
          </div>
        ) : (
          <div className="w-full h-full flex-1">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center py-20 text-[#9A8B7C] font-display font-bold text-lg animate-pulse">
                  Opening your storybook...
                </div>
              }
            >
            {stage === 0 && (
              <WarmupBubbles
                key={`${activeUnit.id}-0`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(0)}
                onSkip={() => handleStageSkip(0)}
              />
            )}
            {stage === 1 && (
              <BlendingTrain
                key={`${activeUnit.id}-1`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(1)}
                onSkip={() => handleStageSkip(1)}
              />
            )}
            {stage === 2 && (
              <WordBuilder
                key={`${activeUnit.id}-2`}
                unit={activeUnit}
                onComplete={() => handleStageComplete(2)}
                onSkip={() => handleStageSkip(2)}
              />
            )}
            {stage === 3 && (
              <MiniBook
                key={`${activeUnit.id}-3`}
                unit={activeUnit}
                readerName={activeProfile.name}
                onUnlockSticker={() => markStageDone(activeUnit.id, 3, activeUnit.stickerId)}
                onComplete={() => handleStageComplete(3)}
                onNextUnit={
                  UNITS.findIndex((u) => u.id === activeUnit.id) + 1 < UNITS.length
                    ? () => {
                        const idx = UNITS.findIndex((u) => u.id === activeUnit.id);
                        const next = UNITS[idx + 1];
                        if (next) handleOpenUnit(next);
                      }
                    : undefined
                }
                onSkip={() => handleStageSkip(3)}
                onWordTapped={handleRecordTappedWord}
              />
            )}
            </Suspense>
          </div>
        )}
      </main>
      </div>

      {/* Modals (code-split via React.lazy for instant tablet first paint) */}
      <Suspense fallback={null}>
      {showParentModal && (
        <ParentModal
          unit={activeUnit}
          onClose={() => setShowParentModal(false)}
          onResetProgress={handleResetProgress}
        />
      )}
      {showStickers && (
        <StickerAlbum
          readerName={activeProfile.name}
          unlockedStickers={progress.stickers}
          meadowGear={progress.meadowGear ?? {}}
          onEquipAccessory={handleEquipAccessory}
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
        <RazCompanionModal
          profileId={activeProfile.id}
          onClose={() => setShowRaz(false)}
        />
      )}
      {showChallenge && (
        <ChallengeModal onClose={() => setShowChallenge(false)} />
      )}
      {showProfiles && (
        <ProfileModal
          profiles={profilesStore.profiles}
          activeId={activeProfile.id}
          onSelect={handleSelectProfile}
          onCreate={handleCreateProfile}
          onUpdate={handleUpdateProfile}
          onDelete={handleDeleteProfile}
          onClose={() => setShowProfiles(false)}
        />
      )}
      {showPassport && (
        <ProgressMapModal
          readerName={activeProfile.name}
          completedStages={progress.completedStages}
          unlockedStickers={progress.stickers}
          onJumpToUnit={handleOpenUnit}
          onClose={() => setShowPassport(false)}
        />
      )}
      </Suspense>
    </div>
  );
}

export default App;
