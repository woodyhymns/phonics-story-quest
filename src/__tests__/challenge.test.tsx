import { describe, it, afterEach, beforeEach, expect, vi } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent, act } from '@testing-library/react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ChallengeModal } from '../components/ChallengeModal';
import * as sound from '../utils/audio';

vi.mock('../utils/audio', () => ({
  playWord: vi.fn(() => Promise.resolve()),
  playChallengePrompt: vi.fn(() => Promise.resolve()),
  stopCurrentSpeech: vi.fn(),
  playSuccessSfx: vi.fn(),
  playFanfareSfx: vi.fn(),
  playGentleTryAgainSfx: vi.fn(),
}));

const words = ['bike','chat','plop','star','tree','corn','rain','snow','clouds','pond','sky','rock'];
const pairs = [
  ['cake','lake'],['pig','big'],['boat','coat'],['ship','chip'],['sun','run'],
  ['bee','tree'],['town','down'],['wing','ring'],['play','day'],['kite','light'],
];
const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}));
const advance = async (ms: number) => act(async () => {await vi.advanceTimersByTimeAsync(ms)});
const manifest = JSON.parse(readFileSync('public/audio/verified_manifest.json','utf8'));
const verified = (word: string) => {
  const path = 'words/'+word+'.mp3';
  const hash = createHash('sha256').update(readFileSync('public/audio/'+path)).digest('hex').slice(0,16);
  expect(manifest[path],word).toBe(hash);
};

describe('Challenge playback and progress', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    render(<ChallengeModal onClose={vi.fn()} />);
  });
  afterEach(() => {cleanup();vi.useRealTimers()});
  it.each(['Missing Word','Rhyme Match'])('plays every verified hint without scoring and completes %s',async (game) => {
    click(game);
    const rhyme = game === 'Rhyme Match';
    const rounds = rhyme ? pairs : words.map(answer=>['',answer]);
    for (const [i, [target, answer]] of rounds.entries()) {
      if (target) {
        verified(target);
        click('Listen to '+target);
        expect(sound.playWord).toHaveBeenLastCalledWith(target);
      }
      const hints = screen.getAllByRole('button',{name:/^Hear hint:/});
      expect(hints).toHaveLength(3);
      for (const hint of hints) {
        const w = hint.getAttribute('aria-label')!.split(': ')[1];
        verified(w);
        fireEvent.click(hint);
        expect(sound.playWord).toHaveBeenLastCalledWith(w);
      }
      expect(screen.getByText((rhyme?'Pair ':'Sentence ')+(i+1)+' / '+rounds.length)).toBeVisible();
      click(answer);
      expect(sound.playWord).toHaveBeenLastCalledWith(answer);
      expect(screen.getByRole('button',{name:answer})).toBeDisabled();
      await advance(2000);
    }
    expect(sound.playFanfareSfx).toHaveBeenCalledTimes(1);
    click('Play Again');
    expect(screen.getByText((rhyme?'Pair ':'Sentence ')+'1 / '+rounds.length)).toBeVisible();
  });
  it('switches during solved feedback, preserves progress, and does not lock on a repeated tab tap',async()=>{
    click('Missing Word');click('bike');click('Missing Word');click('Rhyme Match');
    click('frog');click('sun');click('lake');click('Missing Word');
    await advance(8000);
    expect(screen.getByText('Sentence 2 / 12')).toBeVisible();
    expect(sound.playSuccessSfx).not.toHaveBeenCalled();
    click('Rhyme Match');expect(screen.getByText('Pair 2 / 10')).toBeVisible();
    click('big');await advance(1800);expect(screen.getByText('Pair 3 / 10')).toBeVisible();
  });
  it('waits for slow audio, then advances without clipping it',async()=>{
    let finish!:()=>void;
    vi.mocked(sound.playWord).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve}));
    click('Missing Word');click('bike');
    await advance(2600);
    expect(screen.getByText('Sentence 1 / 12')).toBeVisible();
    finish();await advance(1100);
    expect(screen.getByText('Sentence 2 / 12')).toBeVisible();
  });
  it('recovers from stalled playback and ignores a late response',async()=>{
    let finish!:()=>void;
    vi.mocked(sound.playWord).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve}));
    click('Rhyme Match');click('lake');await advance(7000);
    finish();await advance(4000);
    expect(screen.getByText('Pair 2 / 10')).toBeVisible();
    expect(sound.playSuccessSfx).not.toHaveBeenCalled();
  });
  it('cancels sort feedback when the next word is previewed',async()=>{
    const shortA=new Set(['cat','hat','mat','rat']);
    const getPromptBtn=()=>screen.getByText(/Which basket does this word belong in/i).parentElement!.querySelector('button')!;
    const firstWord=getPromptBtn().textContent!.trim();
    click(shortA.has(firstWord)?'Short a (cat)':'Long a_e (cake)');
    const nextBtn=getPromptBtn();
    const nextWord=nextBtn.textContent!.trim();
    fireEvent.click(nextBtn);await advance(2000);
    expect(sound.playWord).toHaveBeenLastCalledWith(nextWord);
    expect(sound.playSuccessSfx).not.toHaveBeenCalled();
  });
  it('cleans up pending sounds and timers on unmount',async()=>{
    let finish!:()=>void;
    vi.mocked(sound.playWord).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve}));
    click('Rhyme Match');click('lake');vi.mocked(sound.stopCurrentSpeech).mockClear();
    cleanup();expect(sound.stopCurrentSpeech).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);finish();await advance(8000);
    expect(sound.playSuccessSfx).not.toHaveBeenCalled();
  });
});
