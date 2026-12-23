// Audio manager: plays pre-generated crisp US English MP3s on ONE single shared HTMLAudioElement
// (making overlapping speech physically impossible even on rapid multi-button tapping!) + Web Audio SFX

let sharedAudio: HTMLAudioElement | null = null;
let activeCleanup: (() => void) | null = null;
let speechGeneration = 0;
let audioCtx: AudioContext | null = null;

function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function stopActiveAudio() {
  if (activeCleanup) {
    const fn = activeCleanup;
    activeCleanup = null;
    fn();
  }
  if (sharedAudio) {
    sharedAudio.onplay = null;
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // ignore in headless/jsdom
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function stopCurrentSpeech() {
  speechGeneration += 1;
  stopActiveAudio();
}

function playMp3(url: string, fallbackText?: string, preserveSequence = false): Promise<void> {
  return new Promise((resolve) => {
    if (preserveSequence) {
      stopActiveAudio();
    } else {
      stopCurrentSpeech();
    }
    const myGen = speechGeneration;
    const audio = getSharedAudio();
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (activeCleanup === finish) activeCleanup = null;
      audio.onended = null;
      audio.onerror = null;
      resolve();
    };

    activeCleanup = finish;
    audio.onended = finish;
    audio.onerror = () => {
      if (settled || myGen !== speechGeneration) {
        finish();
        return;
      }
      if (fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(fallbackText);
        u.lang = 'en-US';
        u.rate = 0.85;
        u.onend = finish;
        u.onerror = finish;
        window.speechSynthesis.speak(u);
      } else {
        finish();
      }
    };
    audio.src = url;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore
    }
    audio.play().catch(finish);
  });
}

const AUDIO_VERSION = 'v17';
const BASE = import.meta.env.BASE_URL || '/';

export function playMagicChimeSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [880, 1174.66];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = ctx.currentTime + idx * 0.06;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.18);
  });
}

function playPhonemeInternal(soundKey: string, preserveSequence: boolean): Promise<void> {
  const key = soundKey.toLowerCase();
  if (key === 'silent') {
    playMagicChimeSfx();
    return new Promise((r) => setTimeout(r, 180));
  }
  return playMp3(`${BASE}audio/phonemes/${key}.mp3?${AUDIO_VERSION}`, key, preserveSequence);
}

export function playPhoneme(soundKey: string): Promise<void> {
  return playPhonemeInternal(soundKey, false);
}

export function playWord(word: string): Promise<void> {
  const key = word.toLowerCase().replace(/[^a-z]/g, '');
  return playMp3(`${BASE}audio/words/${key}.mp3?${AUDIO_VERSION}`, key);
}

export function playSentence(sentenceId: string, fallbackText: string): Promise<void> {
  return playMp3(`${BASE}audio/sentences/${sentenceId}.mp3?${AUDIO_VERSION}`, fallbackText);
}

export function playSentenceWithSync(
  sentenceId: string,
  fallbackText: string,
  wordSpans: [number, number][] | undefined,
  onWordIndex: (index: number | null) => void
): Promise<void> {
  return new Promise((resolve) => {
    stopCurrentSpeech();
    const myGen = speechGeneration;
    const url = `${BASE}audio/sentences/${sentenceId}.mp3?${AUDIO_VERSION}`;
    const audio = getSharedAudio();
    let rafId = 0;
    let settled = false;

    const tick = () => {
      if (settled || myGen !== speechGeneration || audio.paused || audio.ended) return;
      if (wordSpans && wordSpans.length > 0) {
        const ms = audio.currentTime * 1000;
        const idx = wordSpans.findIndex(([start, end]) => ms >= start && ms <= end + 40);
        onWordIndex(idx >= 0 ? idx : null);
      }
      rafId = requestAnimationFrame(tick);
    };

    const cleanup = () => {
      if (settled) return;
      settled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (activeCleanup === cleanup) activeCleanup = null;
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      onWordIndex(null);
      resolve();
    };

    activeCleanup = cleanup;

    audio.onplay = () => {
      if (!settled && myGen === speechGeneration && wordSpans && wordSpans.length > 0) {
        onWordIndex(0);
        rafId = requestAnimationFrame(tick);
      }
    };
    audio.onended = cleanup;
    audio.onerror = () => {
      if (settled || myGen !== speechGeneration) {
        cleanup();
        return;
      }
      if (rafId) cancelAnimationFrame(rafId);
      onWordIndex(null);
      if (fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(fallbackText);
        u.lang = 'en-US';
        u.rate = 0.85;
        u.onend = cleanup;
        u.onerror = cleanup;
        window.speechSynthesis.speak(u);
      } else {
        cleanup();
      }
    };
    audio.src = url;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore
    }
    audio.play().catch(cleanup);
  });
}

export function playPrompt(promptKey: string, fallbackText?: string): Promise<void> {
  return playMp3(`${BASE}audio/prompts/${promptKey}.mp3?${AUDIO_VERSION}`, fallbackText);
}

export function playQuizAudio(quizId: string, fallbackText?: string): Promise<void> {
  return playMp3(`${BASE}audio/quiz/${quizId}.mp3?${AUDIO_VERSION}`, fallbackText);
}

export function playQuizChoice(quizId: string, choiceIdx: number, fallbackText?: string): Promise<void> {
  return playMp3(`${BASE}audio/quiz_choices/${quizId}_c${choiceIdx}.mp3?${AUDIO_VERSION}`, fallbackText);
}

export function playChallengePrompt(itemId: string, fallbackText?: string): Promise<void> {
  return playMp3(`${BASE}audio/challenge/${itemId}_prompt.mp3?${AUDIO_VERSION}`, fallbackText);
}

export function speakQuizChoice(text: string): Promise<void> {
  stopCurrentSpeech();
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.88;
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

const prefetchedUrls = new Set<string>();

/** Quietly warm the Service Worker cache for a unit's phonemes, words, and story sentences. */
export function prefetchUnitAudio(urls: { phonemes: string[]; words: string[]; sentences: string[] }) {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  const all: string[] = [
    ...urls.phonemes.filter((k) => k !== 'silent').map((k) => `${BASE}audio/phonemes/${k.toLowerCase()}.mp3?${AUDIO_VERSION}`),
    ...urls.words.map((w) => `${BASE}audio/words/${w.toLowerCase().replace(/[^a-z]/g, '')}.mp3?${AUDIO_VERSION}`),
    ...urls.sentences.map((id) => `${BASE}audio/sentences/${id}.mp3?${AUDIO_VERSION}`),
  ];
  const queue = all.filter((u) => !prefetchedUrls.has(u));
  queue.forEach((u) => prefetchedUrls.add(u));

  // Fetch gently 3 at a time so we never saturate a weak mobile network
  let idx = 0;
  const worker = async () => {
    while (idx < queue.length) {
      const url = queue[idx++];
      try {
        await fetch(url, { mode: 'same-origin' });
      } catch {
        // ignore offline/weak-network prefetch errors
      }
    }
  };
  for (let i = 0; i < 3; i++) {
    void worker();
  }
}

export async function playBlendSequence(
  letters: string[],
  fullWord: string,
  onStep?: (index: number) => void,
  soundKeys?: string[]
) {
  stopCurrentSpeech();
  const gen = speechGeneration;

  for (let i = 0; i < letters.length; i++) {
    if (gen !== speechGeneration) {
      onStep?.(-1);
      return;
    }
    onStep?.(i);
    const key = soundKeys?.[i] ?? letters[i];
    await playPhonemeInternal(key, true);
    if (gen !== speechGeneration) {
      onStep?.(-1);
      return;
    }
    await new Promise((r) => setTimeout(r, 110));
    if (gen !== speechGeneration) {
      onStep?.(-1);
      return;
    }
  }
  onStep?.(letters.length);
  await new Promise((r) => setTimeout(r, 140));
  if (gen !== speechGeneration) {
    onStep?.(-1);
    return;
  }
  const cleanWord = fullWord.toLowerCase().replace(/[^a-z]/g, '');
  await playMp3(`${BASE}audio/words/${cleanWord}.mp3?${AUDIO_VERSION}`, cleanWord, true);
  onStep?.(-1);
}

export function playPopSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(380, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.09);
  gain.gain.setValueAtTime(0.18, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.11);
}

export function playSuccessSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = ctx.currentTime + idx * 0.08;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.18, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  });
}

export function playGentleTryAgainSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.18);
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.2);
}

export function playFanfareSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = ctx.currentTime + idx * 0.11;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}
