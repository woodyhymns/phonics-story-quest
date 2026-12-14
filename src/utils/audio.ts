// Audio manager: plays pre-generated crisp US English MP3s with Web Speech fallback + Web Audio API SFX

let currentAudio: HTMLAudioElement | null = null;
let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopCurrentSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function playMp3(url: string, fallbackText?: string): Promise<void> {
  return new Promise((resolve) => {
    stopCurrentSpeech();
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      if (fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(fallbackText);
        u.lang = 'en-US';
        u.rate = 0.85;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      } else {
        resolve();
      }
    };
    audio.play().catch(() => resolve());
  });
}

const AUDIO_VERSION = 'v11';
const BASE = import.meta.env.BASE_URL || '/';

export function playMagicChimeSfx() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [880, 1174.66]; // A5 -> D6 soft fairy twinkle for silent Magic E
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

export function playPhoneme(soundKey: string): Promise<void> {
  const key = soundKey.toLowerCase();
  if (key === 'silent') {
    playMagicChimeSfx();
    return new Promise((r) => setTimeout(r, 180));
  }
  return playMp3(`${BASE}audio/phonemes/${key}.mp3?${AUDIO_VERSION}`, key);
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
    const url = `${BASE}audio/sentences/${sentenceId}.mp3?${AUDIO_VERSION}`;
    const audio = new Audio(url);
    currentAudio = audio;
    let rafId = 0;

    const tick = () => {
      if (currentAudio !== audio || audio.paused || audio.ended) return;
      if (wordSpans && wordSpans.length > 0) {
        const ms = audio.currentTime * 1000;
        const idx = wordSpans.findIndex(([start, end]) => ms >= start && ms <= end + 40);
        onWordIndex(idx >= 0 ? idx : null);
      }
      rafId = requestAnimationFrame(tick);
    };

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (currentAudio === audio) currentAudio = null;
      onWordIndex(null);
      resolve();
    };

    audio.onplay = () => {
      if (wordSpans && wordSpans.length > 0) {
        onWordIndex(0);
        rafId = requestAnimationFrame(tick);
      }
    };
    audio.onended = cleanup;
    audio.onerror = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (currentAudio === audio) currentAudio = null;
      onWordIndex(null);
      if (fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(fallbackText);
        u.lang = 'en-US';
        u.rate = 0.85;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      } else {
        resolve();
      }
    };
    audio.play().catch(cleanup);
  });
}

export function playPrompt(promptKey: string, fallbackText?: string): Promise<void> {
  return playMp3(`${BASE}audio/prompts/${promptKey}.mp3?${AUDIO_VERSION}`, fallbackText);
}

export async function playBlendSequence(
  letters: string[],
  fullWord: string,
  onStep?: (index: number) => void,
  soundKeys?: string[]
) {
  for (let i = 0; i < letters.length; i++) {
    onStep?.(i);
    const key = soundKeys?.[i] ?? letters[i];
    await playPhoneme(key);
    await new Promise((r) => setTimeout(r, 110));
  }
  onStep?.(letters.length); // signal full word
  await new Promise((r) => setTimeout(r, 140));
  await playWord(fullWord);
  onStep?.(-1);
}

// Playful Web Audio API sound effects (zero external dependencies)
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
  const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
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
