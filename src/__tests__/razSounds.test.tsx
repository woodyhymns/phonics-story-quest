import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { getRazSoundTiles, splitIntoSoundChunks, RAZ_DECKS } from '../data/razWords';
import { RazCompanionModal } from '../components/RazCompanionModal';
import { playPhoneme } from '../utils/audio';

vi.mock('../utils/audio', () => ({
  playWord: vi.fn(), playPhoneme: vi.fn(), playPopSfx: vi.fn(), playSuccessSfx: vi.fn(),
  playGentleTryAgainSfx: vi.fn(), stopCurrentSpeech: vi.fn(),
}));

const cases = [
  ['look', 'l oo k', 'l oo_short k'], ['moon', 'm oo n', 'm oo n'],
  ['come', 'c o m e', 'c u m silent'], ['make', 'm a k e', 'm a_long k silent'],
  ['said', 's ai d', 's e d'], ['play', 'p l ay', 'p l ay'],
  ['duck', 'd u ck', 'd u ck'], ['jump', 'j u m p', 'j u m p'],
  ['quite', 'qu i t e', 'q i_long t silent'], ['quick', 'qu i ck', 'q i ck'],
  ['queen', 'qu ee n', 'q ee n'], ['cube', 'c u b e', 'c u_long b silent'],
  ['home', 'h o m e', 'h oa m silent'], ['name', 'n a m e', 'n a_long m silent'],
  ['give', 'g i v e', 'g i v silent'], ['down', 'd ow n', 'd ou n'],
  ['grow', 'g r ow', 'g r ow'], ['these', 'th e s e', 'th_voiced ee z silent'],
  ['moth', 'm o th', 'm o th'], ['right', 'r igh t', 'r i_long t'],
  ['book', 'b oo k', 'b oo_short k'], ['cake', 'c a k e', 'c a_long k silent'],
];
describe('RAZ custom pronunciation', () => {
  beforeEach(() => {localStorage.clear();vi.clearAllMocks()});
  afterEach(() => cleanup());
  it.each(cases)('preserves spelling and sound order in %s', (word, spelling, expected) => {
    expect(splitIntoSoundChunks(word)).toEqual(spelling.split(' '));
    expect(getRazSoundTiles(word.toUpperCase()+'!').map(tile=>tile.soundKey)).toEqual(expected.split(' '));
  });
  it('round trips every deck entry and has every required sound', () => {
    const words = RAZ_DECKS.flatMap(d => d.words);
    expect(words).toHaveLength(96);
    for (const word of [...words, ...cases.map(c => c[0])]) {
      const tiles=getRazSoundTiles(word);
      expect(tiles.map(t=>t.letters).join('')).toBe(word.toLowerCase());
      for(const {soundKey} of tiles) if(soundKey!=='silent') {
        expect(existsSync('public/audio/phonemes/'+soundKey+'.mp3'), word+' '+soundKey).toBe(true);
      }
    }
  });
  it.each(cases.slice(0,12))('plays mapped sound keys from shuffled tiles in %s', (word, spelling, expected) => {
    render(<RazCompanionModal onClose={()=>{}}/>);
    fireEvent.click(screen.getByRole('button', {name:"Today's RAZ Words"}));
    fireEvent.change(screen.getByRole('textbox'),{target:{value:word}});
    fireEvent.click(screen.getByRole('button',{name:'Add'}));
    for(const letters of spelling.split(' ')) fireEvent.click(screen.getAllByRole('button',{name:letters})[0]);
    expect(vi.mocked(playPhoneme).mock.calls.map(([key])=>key)).toEqual(expected.split(' '));
    expect(screen.getByText(/Awesome! You spelled/)).toBeInTheDocument();
  });
});

