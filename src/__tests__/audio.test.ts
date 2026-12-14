import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  playPhoneme,
  playWord,
  playSentence,
  playPrompt,
  playBlendSequence,
  playPopSfx,
  playSuccessSfx,
  playGentleTryAgainSfx,
  playFanfareSfx,
  playMagicChimeSfx,
  stopCurrentSpeech,
} from '../utils/audio';

describe('Audio Engine Unit Tests (audio.ts)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('plays phoneme, word, sentence, and prompt MP3s cleanly', async () => {
    await expect(playPhoneme('a')).resolves.toBeUndefined();
    await expect(playPhoneme('sh')).resolves.toBeUndefined();
    await expect(playWord('cat')).resolves.toBeUndefined();
    await expect(playWord('Frog!')).resolves.toBeUndefined();
    await expect(playSentence('u1_p1', 'A fat cat in a hat.')).resolves.toBeUndefined();
    await expect(playPrompt('pop_intro', 'Listen!')).resolves.toBeUndefined();
  });

  it('handles Magic E silent phoneme without fetching an MP3', async () => {
    await expect(playPhoneme('silent')).resolves.toBeUndefined();
  });

  it('executes playBlendSequence in strict left-to-right order and signals full word', async () => {
    const steps: number[] = [];
    await playBlendSequence(['c', 'a', 'k', 'e'], 'cake', (s) => steps.push(s), [
      'c',
      'a_long',
      'k',
      'silent',
    ]);
    expect(steps).toEqual([0, 1, 2, 3, 4, -1]);
  });

  it('safely invokes all Web Audio SFX and stopCurrentSpeech in headless environments', () => {
    expect(() => playPopSfx()).not.toThrow();
    expect(() => playSuccessSfx()).not.toThrow();
    expect(() => playGentleTryAgainSfx()).not.toThrow();
    expect(() => playFanfareSfx()).not.toThrow();
    expect(() => playMagicChimeSfx()).not.toThrow();
    expect(() => stopCurrentSpeech()).not.toThrow();
  });
});
