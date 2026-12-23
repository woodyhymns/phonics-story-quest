import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  BookOpen,
  Sparkles,
  Check,
  ChevronRight,
  ChevronLeft,
  Wand2,
  Heart,
  Star,
  Map,
  Mic,
  Square,
  Play,
  MessageCircle,
  Gift,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { PhonicsUnit, StoryToken } from '../data/units';
import { VOWEL_GRAPHEMES, deterministicShuffle } from '../data/phonicsHelpers';
import { STORY_QUIZZES } from '../data/storyQuizzes';
import { MEADOW_ACCESSORIES } from '../data/accessories';
import { AccessoryIcon } from './StickerAlbum';
import timingsData from '../data/timings.json';
import { Illustration } from './Illustrations';
import { StoryStudio } from './StoryStudio';
import {
  playWord,
  playSentenceWithSync,
  playPrompt,
  playQuizAudio,
  playQuizChoice,
  playBlendSequence,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
  playFanfareSfx,
  stopCurrentSpeech,
} from '../utils/audio';

const TIMINGS = timingsData as unknown as Record<string, [number, number][]>;

interface Props {
  unit: PhonicsUnit;
  readerName?: string;
  onComplete: () => void;
  onNextUnit?: () => void;
  onSkip?: () => void;
  onUnlockSticker?: () => void;
  onWordTapped?: (word: string) => void;
}

export const MiniBook: React.FC<Props> = ({
  unit,
  readerName,
  onComplete,
  onNextUnit,
  onSkip,
  onUnlockSticker,
  onWordTapped,
}) => {
  const [phase, setPhase] = useState<'heart' | 'book' | 'quiz' | 'studio' | 'celebrate'>('heart');
  const [readMode, setReadMode] = useState<'readToMe' | 'readByMyself'>('readToMe');
  const [tappedHeart, setTappedHeart] = useState<Record<string, boolean>>({});

  // Story Comprehension Quiz state
  const quizQuestions = STORY_QUIZZES[unit.id] ?? [];
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizWrongIdx, setQuizWrongIdx] = useState<number | null>(null);
  const [quizCorrectIdx, setQuizCorrectIdx] = useState<number | null>(null);

  // Gift Box Unboxing state
  const [giftOpened, setGiftOpened] = useState(false);
  const unitAccessory = MEADOW_ACCESSORIES.find((a) => a.unitId === unit.id);

  const [pageIdx, setPageIdx] = useState(0);
  const [visitedPages, setVisitedPages] = useState<Record<number, boolean>>({ 0: true });
  const [stampedPages, setStampedPages] = useState<Record<number, boolean>>({});
  const [soundOutMode, setSoundOutMode] = useState(false);
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const [blendingLetters, setBlendingLetters] = useState<{
    word: string;
    letters: string[];
    soundKeys?: string[];
    step: number;
  } | null>(null);

  // Voice Recorder ("Read Aloud & Hear Yourself!")
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recordings, setRecordings] = useState<Record<number, string>>({});
  const [recordError, setRecordError] = useState<string | null>(null);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingsRef = useRef<Record<number, string>>({});
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);
  const turnTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const stopMicMonitor = () => {
    if (micRafRef.current !== null) {
      window.cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => {});
      micAudioCtxRef.current = null;
    }
    if (isMountedRef.current) setMicLevel(0);
  };

  const startMicMonitor = (stream: MediaStream) => {
    stopMicMonitor();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      micAudioCtxRef.current = ctx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!isMountedRef.current || micAudioCtxRef.current !== ctx) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setMicLevel(Math.min(1, rms * 4.5));
        micRafRef.current = window.requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Fall back to CSS wave animation if Web Audio API is restricted
    }
  };

  const heartIntroRef = useRef(false);
  const bookIntroRef = useRef(false);

  const page = unit.story[Math.min(pageIdx, unit.story.length - 1)];

  useEffect(() => {
    recordingsRef.current = recordings;
  }, [recordings]);

  // Clean up mic, voice playback, timers, and recorded blob URLs ONLY on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (turnTimerRef.current) window.clearTimeout(turnTimerRef.current);
      stopMicMonitor();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (voiceAudioElRef.current) {
        voiceAudioElRef.current.pause();
        voiceAudioElRef.current.removeAttribute('src');
      }
      stopCurrentSpeech();
      Object.values(recordingsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const goToBookPage = (nextIdx: number) => {
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
    if (isRecording && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    stopMicMonitor();
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      setIsPlayingBack(false);
    }
    setRecordError(null);
    stopCurrentSpeech();
    setActiveTokenIdx(null);
    setBlendingLetters(null);
    setPageIdx(Math.max(0, Math.min(unit.story.length - 1, nextIdx)));
  };

  useEffect(() => {
    if (phase === 'heart' && !heartIntroRef.current) {
      heartIntroRef.current = true;
      playPrompt('heart_intro', 'Meet the heart words! Tap each card to listen.');
    }
  }, [phase]);

  // In "Read to Me" mode, auto-narrate each page with karaoke word sync (awaiting book_intro on first open so it never gets cut off!).
  useEffect(() => {
    if (phase !== 'book' || readMode !== 'readToMe') return;
    let cancelled = false;
    let timer: number | null = null;
    const run = async () => {
      if (!bookIntroRef.current) {
        bookIntroRef.current = true;
        await playPrompt('book_intro', 'Time to read your book! Tap any word for help.');
        if (cancelled) return;
      }
      timer = window.setTimeout(() => {
        if (!cancelled) {
          playSentenceWithSync(page.id, page.sentence, TIMINGS[page.id], (idx) => {
            if (!cancelled) setActiveTokenIdx(idx);
          });
        }
      }, 300);
    };
    void run();
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [phase, pageIdx, page, readMode]);

  useEffect(() => {
    if (phase === 'quiz' && quizQuestions[quizIdx]) {
      const q = quizQuestions[quizIdx];
      const timer = window.setTimeout(() => {
        if (isMountedRef.current) playQuizAudio(q.id, q.question);
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [phase, quizIdx, quizQuestions]);

  const handleHeartTap = (word: string) => {
    playPopSfx();
    playWord(word);
    setTappedHeart((prev) => ({ ...prev, [word]: true }));
  };

  const handleTokenTap = async (token: StoryToken, idx: number) => {
    setActiveTokenIdx(idx);
    onWordTapped?.(token.cleanWord);
    if (soundOutMode && token.type === 'cvc' && token.letters) {
      setBlendingLetters({
        word: token.cleanWord,
        letters: token.letters,
        soundKeys: token.soundKeys,
        step: 0,
      });
      await playBlendSequence(
        token.letters,
        token.cleanWord,
        (step) => {
          setBlendingLetters((prev) => (prev ? { ...prev, step } : null));
        },
        token.soundKeys
      );
      setBlendingLetters(null);
    } else {
      await playWord(token.cleanWord);
    }
    setActiveTokenIdx(null);
  };

  const handleReadSentence = () => {
    const spans = TIMINGS[page.id];
    playSentenceWithSync(page.id, page.sentence, spans, (idx) => {
      setActiveTokenIdx(idx);
    });
  };

  const handleToggleRecord = async () => {
    setRecordError(null);
    if (isRecording) {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      setIsRecording(false);
      return;
    }

    stopCurrentSpeech();
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      setIsPlayingBack(false);
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecordError('Recording is not supported in this browser.');
      return;
    }

    try {
      const targetPage = pageIdx;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      // Pick the best MIME type supported by THIS device (iOS/Safari/WeChat use audio/mp4, Chrome uses audio/webm)
      const preferredTypes = [
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t))
          : undefined;

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      recorder.onstop = () => {
        stopMicMonitor();
        stream.getTracks().forEach((t) => t.stop());
        if (!isMountedRef.current) return;
        const actualMime =
          recorder.mimeType || chunksRef.current[0]?.type || supportedMime || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size === 0) {
          setRecordError('No sound captured — please tap Record and speak closer!');
          return;
        }
        const url = URL.createObjectURL(blob);
        setRecordings((prev) => {
          if (prev[targetPage]) URL.revokeObjectURL(prev[targetPage]);
          return { ...prev, [targetPage]: url };
        });
      };
      mediaRecorderRef.current = recorder;
      // 250ms timeslice ensures reliable chunk capture on mobile Android/iOS browsers
      recorder.start(250);
      startMicMonitor(stream);
      setIsRecording(true);
    } catch {
      stopMicMonitor();
      setIsRecording(false);
      setRecordError('Please allow microphone access to record your voice.');
    }
  };

  const handlePlayMyVoice = () => {
    const url = recordings[pageIdx];
    const audioEl = voiceAudioElRef.current;
    if (!url || !audioEl) return;
    stopCurrentSpeech();
    setRecordError(null);
    audioEl.pause();
    audioEl.src = url;
    audioEl.volume = 1.0;
    audioEl.currentTime = 0;
    setIsPlayingBack(true);
    audioEl.onended = () => setIsPlayingBack(false);
    audioEl.onerror = () => {
      setIsPlayingBack(false);
      setRecordError('Could not play recording on this device.');
    };
    audioEl.play().catch(() => {
      setIsPlayingBack(false);
      setRecordError('Tap Hear Me again to play your voice.');
    });
  };

  const handleStampPage = () => {
    if (turnTimerRef.current) return; // Prevent rapid double-tap from skipping two pages or crashing!
    if (isRecording && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    stopMicMonitor();
    stopCurrentSpeech();
    playSuccessSfx();
    const nextStamped = { ...stampedPages, [pageIdx]: true };
    setStampedPages(nextStamped);

    if (pageIdx + 1 < unit.story.length) {
      turnTimerRef.current = window.setTimeout(() => {
        turnTimerRef.current = null;
        goToBookPage(pageIdx + 1);
      }, 450);
    } else {
      turnTimerRef.current = window.setTimeout(() => {
        turnTimerRef.current = null;
        if (readAllPages && quizQuestions.length > 0) {
          setQuizIdx(0);
          setQuizWrongIdx(null);
          setQuizCorrectIdx(null);
          setPhase('quiz');
        } else {
          triggerCelebration();
        }
      }, 450);
    }
  };

  useEffect(() => {
    if (phase === 'book') {
      setVisitedPages((prev) => (prev[pageIdx] ? prev : { ...prev, [pageIdx]: true }));
    }
  }, [phase, pageIdx]);

  const readAllPages = Object.keys(visitedPages).length >= unit.story.length;

  const fireCelebrationFireworks = () => {
    confetti({
      particleCount: 90,
      spread: 75,
      colors: ['#D97757', '#6B9B7B', '#E6A93B', '#D87A88', '#6395B8'],
      origin: { y: 0.6 },
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 60,
        colors: ['#E6A93B', '#D87A88', '#6B9B7B'],
        origin: { x: 0.1, y: 0.65 },
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 60,
        colors: ['#D97757', '#6395B8', '#E6A93B'],
        origin: { x: 0.9, y: 0.65 },
      });
    }, 320);
  };

  const triggerCelebration = () => {
    if (readAllPages) {
      onUnlockSticker?.();
      setGiftOpened(false);
      playSuccessSfx();
    } else {
      playSuccessSfx();
    }
    setPhase('celebrate');
  };

  const handleOpenGiftBox = () => {
    if (giftOpened) return;
    setGiftOpened(true);
    playFanfareSfx();
    fireCelebrationFireworks();
    window.setTimeout(() => {
      if (isMountedRef.current) {
        playPrompt('you_did_it', 'Awesome! You read the whole book!');
      }
    }, 450);
  };

  const handleAnswerQuiz = (choiceIdx: number) => {
    const q = quizQuestions[quizIdx];
    if (!q || quizCorrectIdx !== null) return;
    if (choiceIdx === q.answerIdx) {
      playSuccessSfx();
      setQuizCorrectIdx(choiceIdx);
      setQuizWrongIdx(null);
      window.setTimeout(() => {
        if (!isMountedRef.current) return;
        if (quizIdx + 1 < quizQuestions.length) {
          setQuizIdx((i) => i + 1);
          setQuizCorrectIdx(null);
        } else {
          triggerCelebration();
        }
      }, 850);
    } else {
      playGentleTryAgainSfx();
      setQuizWrongIdx(choiceIdx);
      window.setTimeout(() => {
        if (isMountedRef.current) setQuizWrongIdx(null);
      }, 450);
    }
  };

  const handleFinishStudio = () => {
    setPhase('celebrate');
    if (readAllPages) {
      fireCelebrationFireworks();
    }
  };

  // Phase 1: Heart Words
  if (phase === 'heart') {
    return (
      <div className="flex flex-col items-center justify-between h-full max-w-4xl mx-auto px-4 py-3 gap-5">
        <div className="w-full storybook-card rounded-3xl px-6 py-4 text-center">
          <h2 className="text-2xl font-display font-bold text-[#3D322A] flex items-center justify-center gap-2">
            <Heart className="w-6 h-6 text-[#D87A88] fill-[#D87A88]" />
            Heart Words
          </h2>
          <p className="text-[#8A7B6E] font-semibold mt-1">
            Tap each card to listen. The little heart marks the tricky part to know by heart.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 w-full my-auto">
          {unit.heartWords.map((hw) => {
            const seen = tappedHeart[hw.word];
            return (
              <button
                key={hw.word}
                onClick={() => handleHeartTap(hw.word)}
                className={`wood-btn relative rounded-3xl p-6 flex flex-col items-center justify-center gap-3 border-3 cursor-pointer transition-all ${
                  seen
                    ? 'bg-[#F2F8F4] border-[#6B9B7B]'
                    : 'bg-[#FFFDF9] border-[#EAE0D0] hover:border-[#D87A88]'
                }`}
              >
                <div className="flex items-end justify-center">
                  {hw.parts.map((part, pIdx) => (
                    <div key={pIdx} className="flex flex-col items-center">
                      <div className="h-5 flex items-center justify-center">
                        {part.isHeart && (
                          <Heart className="w-4 h-4 text-[#D87A88] fill-[#D87A88]" />
                        )}
                      </div>
                      <span
                        className={`text-5xl font-display font-bold ${
                          part.isHeart ? 'text-[#D87A88]' : 'text-[#3D322A]'
                        }`}
                      >
                        {part.text}
                      </span>
                    </div>
                  ))}
                </div>
                <Volume2 className="w-5 h-5 text-[#C99A4E]" />
                {seen && (
                  <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[#6B9B7B] text-white flex items-center justify-center animate-pop">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              setReadMode('readToMe');
              setPhase('book');
            }}
            className="wood-btn bg-[#6B9B7B] text-[#FFFDF9] font-display font-bold text-xl sm:text-2xl px-8 py-4 rounded-3xl flex items-center gap-3 cursor-pointer"
          >
            <Volume2 className="w-6 h-6" />
            Read to Me
          </button>
          <button
            onClick={() => {
              setReadMode('readByMyself');
              setPhase('book');
            }}
            className="wood-btn bg-[#D97757] text-[#FFFDF9] font-display font-bold text-xl sm:text-2xl px-8 py-4 rounded-3xl flex items-center gap-3 cursor-pointer"
          >
            <BookOpen className="w-6 h-6" />
            Read by Myself
          </button>
        </div>
      </div>
    );
  }

  // Phase 2.25: Story Comprehension Quiz (RAZ G/H Bridge!)
  if (phase === 'quiz' && quizQuestions[quizIdx]) {
    const q = quizQuestions[quizIdx];
    return (
      <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto px-4 gap-5 animate-pop">
        <div className="storybook-card rounded-[2.5rem] p-6 sm:p-8 w-full space-y-5 text-center">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 bg-[#EBF3F8] text-[#446D8A] font-display font-bold px-3.5 py-1 rounded-full text-xs">
              <HelpCircle className="w-4 h-4" />
              Story Quiz · {quizIdx + 1} / {quizQuestions.length}
            </span>
            <button
              onClick={triggerCelebration}
              className="text-xs font-display font-bold text-[#9A8B7C] hover:text-[#3D322A] cursor-pointer"
            >
              Skip to Gift →
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => playQuizAudio(q.id, q.question)}
              className="wood-btn px-5 py-2 rounded-2xl bg-[#6395B8] text-white font-display font-bold text-sm flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> Listen to Question
            </button>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#3D322A] leading-snug">
              {q.question}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {deterministicShuffle(
              q.choices.map((choice, origIdx) => ({ choice, origIdx })),
              `quiz:${unit.id}:${q.id}`
            ).map(({ choice, origIdx }, displayIdx) => {
              const isCorrect = quizCorrectIdx === origIdx;
              const isWrong = quizWrongIdx === origIdx;
              return (
                <div key={choice} className="flex items-stretch gap-2.5">
                  <button
                    type="button"
                    aria-label={`Listen to option ${displayIdx + 1}`}
                    onClick={() => playQuizChoice(q.id, origIdx, choice)}
                    className="wood-btn shrink-0 w-14 rounded-2xl bg-[#EBF3F8] hover:bg-[#DCEAF4] border-2 border-[#C7DCEB] text-[#446D8A] flex items-center justify-center cursor-pointer"
                    title="Listen to this choice"
                  >
                    <Volume2 className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnswerQuiz(origIdx)}
                    className={`wood-btn flex-1 py-4 px-5 rounded-2xl border-2 font-display font-bold text-lg sm:text-xl flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      isCorrect
                        ? 'bg-[#6B9B7B] border-[#598769] text-white scale-102'
                        : isWrong
                        ? 'animate-shake bg-[#F2D5D9] border-[#D87A88] text-[#B85A69]'
                        : 'bg-[#FAF5EC] border-[#EAE0D0] text-[#3D322A] hover:border-[#D97757]'
                    }`}
                  >
                    {isCorrect && <CheckCircle2 className="w-6 h-6" />}
                    {choice}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Phase 2.5: Story Studio (Scrambled Sentence Builder + Handwriting Pad!)
  if (phase === 'studio') {
    return <StoryStudio unit={unit} onFinish={handleFinishStudio} />;
  }

  // Phase 3: Celebration & Sticker Unlock
  if (phase === 'celebrate') {
    return (
      <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto px-4 text-center gap-6 animate-pop">
        <div className="storybook-card rounded-[2.5rem] p-8 flex flex-col items-center gap-4 w-full">
          <span className="inline-flex items-center gap-1.5 bg-[#FAF0DC] text-[#B87D28] font-display font-bold px-4 py-1.5 rounded-full text-sm">
            <Sparkles className="w-4 h-4" />
            {readAllPages
              ? 'Book Complete!'
              : `${Object.keys(visitedPages).length} / ${unit.story.length} Pages Read`}
          </span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-[#3D322A]">
            {readAllPages
              ? readerName && readerName !== 'Reader'
                ? `Way to go, ${readerName}! You read "${unit.title}"!`
                : `You read "${unit.title}"!`
              : `Keep exploring "${unit.title}"!`}
          </h2>
          <div className="w-44 h-44 rounded-3xl bg-[#FAF5EC] border-2 border-[#EAE0D0] flex items-center justify-center animate-float my-2 p-2 overflow-hidden">
            {readAllPages && !giftOpened ? (
              <button
                onClick={handleOpenGiftBox}
                aria-label="Open Gift Box"
                className="relative overflow-hidden w-full h-full rounded-2xl bg-gradient-to-br from-[#FBF0F2] to-[#FAF0DC] border-2 border-dashed border-[#D97757] flex flex-col items-center justify-center gap-2 cursor-pointer animate-hint-glow animate-shimmer hover:scale-105 transition-transform"
              >
                <Gift className="w-16 h-16 text-[#D97757]" />
                <span className="font-display font-bold text-sm text-[#C45E3E] px-2">
                  Tap to Open Gift!
                </span>
              </button>
            ) : (
              <Illustration name={unit.mascot} className="w-full h-full" />
            )}
          </div>
          <p className="text-lg font-display font-bold text-[#6B9B7B] flex flex-wrap items-center justify-center gap-2">
            <Star className="w-5 h-5 text-[#E6A93B] fill-[#E6A93B]" />
            {readAllPages
              ? giftOpened
                ? `Unlocked ${unit.stickerName}${unitAccessory ? ` + ${unitAccessory.name}` : ''}!`
                : 'Tap your glowing gift box above for fireworks & a surprise!'
              : `Read all ${unit.story.length} pages to collect ${unit.stickerName}!`}
          </p>
          {readAllPages && giftOpened && unitAccessory && (
            <div className="inline-flex items-center gap-2 bg-[#FAF0DC] border-2 border-[#E6C994] rounded-2xl px-4 py-1.5 animate-pop">
              <AccessoryIcon icon={unitAccessory.icon} className="w-5 h-5" color={unitAccessory.color} />
              <span className="font-display font-bold text-sm text-[#8A611C]">
                New Meadow Gift: {unitAccessory.name}
              </span>
            </div>
          )}
          {/* Dialogic Reading Conversation Prompt */}
          <div className="w-full bg-[#FAF5EC] border-2 border-[#EAE0D0] rounded-2xl px-5 py-3.5 text-left flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-[#D97757] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-display font-bold uppercase tracking-wider text-[#9A8B7C]">
                Talk Together
              </p>
              <p className="text-base font-display font-bold text-[#3D322A]">
                {unit.talkQuestion}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2 w-full">
            {!readAllPages && (
              <button
                onClick={() => {
                  const firstUnread = unit.story.findIndex((_, i) => !visitedPages[i]);
                  setPageIdx(firstUnread >= 0 ? firstUnread : 0);
                  setPhase('book');
                }}
                className="wood-btn bg-[#6B9B7B] text-[#FFFDF9] font-display font-bold text-lg px-7 py-3.5 rounded-3xl flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-5 h-5" />
                Finish Missing Pages
              </button>
            )}
            {readAllPages && onNextUnit && (
              <button
                onClick={onNextUnit}
                className="wood-btn bg-[#6B9B7B] text-[#FFFDF9] font-display font-bold text-lg sm:text-xl px-8 py-3.5 rounded-3xl flex items-center gap-2 cursor-pointer"
              >
                Next Story
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
            <button
              onClick={() => setPhase('studio')}
              className="wood-btn bg-[#6395B8] text-[#FFFDF9] font-display font-bold text-base sm:text-lg px-6 py-3.5 rounded-3xl flex items-center gap-2 cursor-pointer"
            >
              <Wand2 className="w-5 h-5" />
              Story Studio
            </button>
            <button
              onClick={() => (readAllPages ? onComplete() : (onSkip ?? onComplete)())}
              className="wood-btn bg-[#D97757] text-[#FFFDF9] font-display font-bold text-base sm:text-lg px-7 py-3.5 rounded-3xl flex items-center gap-2 cursor-pointer"
            >
              <Map className="w-5 h-5" />
              Back to Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleToggleReadMode = () => {
    playPopSfx();
    setReadMode((prev) => {
      const next = prev === 'readToMe' ? 'readByMyself' : 'readToMe';
      if (next === 'readByMyself') {
        stopCurrentSpeech();
        setActiveTokenIdx(null);
      }
      return next;
    });
  };

  // Phase 2: Open Hardcover Two-Page Spread Book (Landscape Tablet Optimized!)
  const isStamped = stampedPages[pageIdx];
  const hasRecording = Boolean(recordings[pageIdx]);

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-6xl mx-auto px-4 py-1.5 gap-3">
      {/* Mounted audio element for reliable cross-platform (iOS/Android/WeChat) voice playback */}
      <audio ref={voiceAudioElRef} playsInline className="hidden" />
      {recordError && (
        <div className="w-full bg-[#FBF0F2] border border-[#ECC1C8] text-[#B85A69] text-xs font-bold px-4 py-2 rounded-2xl text-center">
          {recordError}
        </div>
      )}
      {/* Book Top Bar */}
      <div className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 storybook-card rounded-2xl px-3 sm:px-5 py-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#D97757] shrink-0" />
          <span className="font-display font-bold text-[#3D322A] text-base sm:text-lg truncate">
            {unit.title}
          </span>
          {/* Page progress dots */}
          <div className="hidden md:flex items-center gap-1.5 ml-1 shrink-0">
            {unit.story.map((p, i) => (
              <button
                key={p.id}
                onClick={() => goToBookPage(i)}
                aria-label={`Page ${i + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  i === pageIdx
                    ? 'w-7 bg-[#D97757]'
                    : stampedPages[i]
                    ? 'w-2.5 bg-[#6B9B7B]'
                    : 'w-2.5 bg-[#DFD3C0]'
                }`}
              />
            ))}
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#9A8B7C] bg-[#FAF5EC] border border-[#EAE0D0] px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
            {pageIdx + 1} / {unit.story.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Quick Reading Mode Toggle Pill */}
          <button
            onClick={handleToggleReadMode}
            aria-pressed={readMode === 'readToMe'}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer whitespace-nowrap ${
              readMode === 'readToMe'
                ? 'bg-[#EBF4EE] text-[#4E7A5E] border-[#B7D4C1]'
                : 'bg-[#FDF0E6] text-[#C45E3E] border-[#EAC6B0]'
            }`}
          >
            {readMode === 'readToMe' ? (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            ) : (
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            )}
            {readMode === 'readToMe' ? 'Read to Me' : 'Read by Myself'}
          </button>

          {/* Toggle Sound-Out Mode */}
          <button
            onClick={() => setSoundOutMode((v) => !v)}
            aria-pressed={soundOutMode}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer whitespace-nowrap ${
              soundOutMode
                ? 'bg-[#9B82B8] text-[#FFFDF9] border-[#886EA6]'
                : 'bg-[#F5F0FA] text-[#7D649C] border-[#DDD2EB]'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            {soundOutMode ? 'Sound-Out: ON' : 'Sound-Out: OFF'}
          </button>
        </div>
      </div>

      {/* Open Two-Page Hardcover Spread on landscape tablets & desktops; top-to-bottom on portrait tablets */}
      <div
        key={page.id}
        className="w-full flex-1 storybook-card rounded-[2rem] p-3.5 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-center relative animate-page-turn"
      >
        {/* Realistic 3D hardcover book center gutter on landscape tablets & desktops */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-10 book-gutter"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-[#D8C9B2] to-transparent"
        />

        {/* Left Page: Full Gouache Illustration Plate */}
        <div className="w-full flex flex-col items-center justify-center">
          <div className="w-full max-h-[58vh] rounded-3xl overflow-hidden border-2 border-[#EAE0D0] bg-[#FAF5EC] shadow-xs">
            <Illustration name={page.scene} className="w-full aspect-16/10 max-h-[56vh]" />
          </div>
        </div>

        {/* Right Page: Large Crisp Typography + Voice Controls */}
        <div className="w-full h-full flex flex-col items-center justify-between gap-5 py-2">
          {/* Tactile Floating Word Decoder Card */}
          <div className="min-h-20 w-full flex items-center justify-center">
            {blendingLetters && (
              <div
                role="status"
                aria-live="polite"
                className="animate-pop flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 bg-[#FFFDF9] border-2 border-[#E6D9C3] shadow-md px-4 py-2.5 rounded-3xl"
              >
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {blendingLetters.letters.map((l, i) => {
                    const isSilent = blendingLetters.soundKeys?.[i] === 'silent';
                    const isVowel = VOWEL_GRAPHEMES.has(l.toLowerCase()) && !isSilent;
                    const isActive =
                      blendingLetters.step === i ||
                      blendingLetters.step === blendingLetters.letters.length;
                    return (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <span
                          className={`min-w-10 h-11 sm:min-w-12 sm:h-12 px-2 rounded-2xl border-2 font-literacy font-bold text-2xl sm:text-3xl flex items-center justify-center transition-all ${
                            isSilent
                              ? 'bg-[#9B82B8] text-[#FFFDF9] border-[#886EA6]'
                              : isVowel
                              ? 'bg-[#D87A88] text-[#FFFDF9] border-[#C76876]'
                              : 'bg-[#6395B8] text-[#FFFDF9] border-[#5283A6]'
                          } ${isActive ? 'scale-110 ring-4 ring-[#E6A93B] shadow-sm' : 'opacity-90'}`}
                        >
                          {l}
                        </span>
                        {isSilent ? (
                          <Sparkles
                            className={`w-3 h-3 transition-transform ${
                              isActive ? 'text-[#E6A93B] scale-125' : 'text-[#9B82B8]'
                            }`}
                          />
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full transition-all ${
                              isActive
                                ? 'bg-[#E6A93B] scale-125'
                                : isVowel
                                ? 'bg-[#D87A88]/60'
                                : 'bg-[#6395B8]/60'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <ChevronRight className="w-5 h-5 text-[#C99A4E] shrink-0" />
                <span
                  className={`font-literacy font-bold text-2xl sm:text-3xl px-3 py-1 rounded-2xl border-2 transition-all ${
                    blendingLetters.step === blendingLetters.letters.length
                      ? 'bg-[#FAF0DC] border-[#E6A93B] text-[#3D322A] scale-105'
                      : 'bg-[#FAF5EC] border-[#EAE0D0] text-[#5C4E43]'
                  }`}
                >
                  {blendingLetters.word}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Sentence Tokens */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 px-1">
            {page.tokens.map((token, tIdx) => {
              const isCvc = token.type === 'cvc';
              const isActive = activeTokenIdx === tIdx;
              return (
                <button
                  key={tIdx}
                  onClick={() => handleTokenTap(token, tIdx)}
                  className={`px-4 py-2 rounded-2xl font-literacy font-bold text-3xl sm:text-4xl transition-all duration-200 cursor-pointer border-b-4 active:translate-y-0.5 ${
                    isActive
                      ? 'bg-[#FDE8B4] text-[#3D322A] border-[#E6A93B] -translate-y-1 shadow-md'
                      : isCvc
                      ? 'bg-[#FAF5EC] hover:bg-[#F3E9D8] text-[#3D322A] border-[#E0D2BC]'
                      : 'bg-[#FBF0F2] hover:bg-[#F6E2E5] text-[#B85A69] border-[#E8C5CB]'
                  }`}
                >
                  <span>{token.text}</span>
                  {isCvc && soundOutMode && token.letters && (
                    <div className="flex justify-center gap-1 mt-1">
                      {token.letters.map((ch, ci) => (
                        <span
                          key={ci}
                          className={`w-1.5 h-1.5 rounded-full ${
                            token.soundKeys?.[ci] === 'silent'
                              ? 'bg-[#9B82B8]'
                              : VOWEL_GRAPHEMES.has(ch.toLowerCase())
                              ? 'bg-[#D87A88]'
                              : 'bg-[#6395B8]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Read-to-Me & Record-My-Voice Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={handleReadSentence}
              className="wood-btn px-5 py-2.5 rounded-2xl bg-[#6395B8] text-[#FFFDF9] font-display font-bold text-base flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" /> Read to Me
            </button>

            <button
              onClick={handleToggleRecord}
              aria-pressed={isRecording}
              className={`wood-btn px-4 py-2.5 rounded-2xl font-display font-bold text-base flex items-center gap-2 cursor-pointer ${
                isRecording
                  ? 'bg-[#D85A6A] text-white ring-4 ring-[#D85A6A]/30'
                  : 'bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#5C4E43]'
              }`}
            >
              {isRecording ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-5 h-5 text-[#D97757]" />}
              {isRecording ? 'Stop' : 'Record Me'}
              {isRecording && (
                <span
                  className="inline-flex items-end gap-0.5 h-4 ml-0.5"
                  aria-hidden="true"
                >
                  {[0.55, 1, 0.75, 0.45].map((weight, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-white/95 animate-wave-bar"
                      style={{
                        height: `${Math.round(Math.max(4, Math.min(16, (0.35 + micLevel * 0.65) * 16 * weight)))}px`,
                        animationDelay: `${idx * 110}ms`,
                      }}
                    />
                  ))}
                </span>
              )}
            </button>

            {hasRecording && !isRecording && (
              <button
                onClick={handlePlayMyVoice}
                disabled={isPlayingBack}
                className="wood-btn px-4 py-2.5 rounded-2xl bg-[#6B9B7B] text-[#FFFDF9] font-display font-bold text-base flex items-center gap-1.5 cursor-pointer animate-pop"
              >
                <Play className="w-4 h-4 fill-white" />
                {isPlayingBack ? 'Playing...' : 'Hear Me'}
              </button>
            )}
          </div>

          {/* Page Navigation */}
          <div className="w-full flex items-center justify-between gap-3 pt-2 border-t border-[#F0E6D6]">
            <button
              onClick={() => goToBookPage(pageIdx - 1)}
              disabled={pageIdx === 0}
              className="wood-btn px-4 py-2.5 rounded-2xl bg-[#F3ECE0] text-[#6E6054] font-display font-bold disabled:opacity-35 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" /> Back
            </button>

            <button
              onClick={handleStampPage}
              className={`wood-btn px-6 py-2.5 rounded-2xl font-display font-bold text-lg text-[#FFFDF9] flex items-center gap-2 cursor-pointer ${
                isStamped ? 'bg-[#6B9B7B]' : 'bg-[#D97757]'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              {pageIdx + 1 < unit.story.length ? 'Next Page' : 'Finish Book'}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
