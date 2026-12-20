import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UNITS } from '../data/units';
import { RAZ_DECKS, splitIntoSoundChunks } from '../data/razWords';
import { STORY_QUIZZES } from '../data/storyQuizzes';
import timingsData from '../data/timings.json';

const ROOT = path.resolve(__dirname, '../..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const IMG_DIR = path.join(ROOT, 'public', 'images');

describe('Curriculum & Asset Invariants (Property Tests)', () => {
  it('contains 20 unique units, each with 6 storybook pages (120 total)', () => {
    expect(UNITS).toHaveLength(20);
    const ids = new Set(UNITS.map((u) => u.id));
    expect(ids.size).toBe(20);
    const totalPages = UNITS.reduce((sum, u) => sum + u.story.length, 0);
    expect(totalPages).toBe(120);
    for (const u of UNITS) {
      expect(u.story).toHaveLength(6);
      expect(u.phonemes).toHaveLength(6);
      expect(u.words.length).toBeGreaterThanOrEqual(6);
      expect(u.heartWords.length).toBeGreaterThanOrEqual(3);
      for (const hw of u.heartWords) {
        expect(hw.parts.some((p) => p.isHeart), `HeartWord "${hw.word}" must have an irregular heart part`).toBe(true);
      }
    }
  });

  it('every word letters array joins exactly to word.word (orthographic invariant)', () => {
    for (const unit of UNITS) {
      for (const w of unit.words) {
        expect(w.letters.join('')).toBe(w.word);
        if (w.soundKeys) {
          expect(w.soundKeys.length).toBe(w.letters.length);
        }
      }
    }
  });

  it('every Heart Word parts array joins exactly to hw.word', () => {
    for (const unit of UNITS) {
      for (const hw of unit.heartWords) {
        expect(hw.parts.map((p) => p.text).join('')).toBe(hw.word);
      }
    }
  });

  it('every storybook page tokens join 100% exactly to page.sentence & cvc letters match cleanWord', () => {
    for (const unit of UNITS) {
      for (const page of unit.story) {
        const joined = page.tokens.map((t) => t.text).join(' ');
        expect(joined, `Token mismatch in ${page.id}`).toBe(page.sentence);
        const spans = (timingsData as Record<string, [number, number][]>)[page.id];
        expect(spans, `Missing karaoke timings for ${page.id}`).toBeDefined();
        expect(spans.length, `Timing count mismatch for ${page.id}`).toBe(page.tokens.length);
        for (const tok of page.tokens) {
          expect(tok.cleanWord).toBe(tok.text.toLowerCase().replace(/[^a-z]/g, ''));
          if (tok.type === 'cvc' && tok.letters) {
            expect(tok.letters.join(''), `Letters mismatch in ${page.id}:${tok.text}`).toBe(tok.cleanWord);
            if (tok.soundKeys) {
              expect(tok.soundKeys.length).toBe(tok.letters.length);
            }
          }
        }
      }
    }
  });

  it('every phoneme, word, sentence, and prompt audio file exists on disk', () => {
    const missing: string[] = [];

    for (const unit of UNITS) {
      for (const p of unit.phonemes) {
        const key = p.soundKey ?? p.letter;
        if (key !== 'silent' && !fs.existsSync(path.join(AUDIO_DIR, 'phonemes', `${key}.mp3`))) {
          missing.push(`phoneme:${key}`);
        }
      }
      for (const w of unit.words) {
        if (!fs.existsSync(path.join(AUDIO_DIR, 'words', `${w.word}.mp3`))) {
          missing.push(`word:${w.word}`);
        }
        w.letters.forEach((l, i) => {
          const key = w.soundKeys?.[i] ?? l;
          if (key !== 'silent' && !fs.existsSync(path.join(AUDIO_DIR, 'phonemes', `${key}.mp3`))) {
            missing.push(`word-phoneme:${key}`);
          }
        });
      }
      for (const hw of unit.heartWords) {
        if (!fs.existsSync(path.join(AUDIO_DIR, 'words', `${hw.word}.mp3`))) {
          missing.push(`heart-word:${hw.word}`);
        }
      }
      for (const page of unit.story) {
        if (!fs.existsSync(path.join(AUDIO_DIR, 'sentences', `${page.id}.mp3`))) {
          missing.push(`sentence:${page.id}`);
        }
        for (const tok of page.tokens) {
          if (!fs.existsSync(path.join(AUDIO_DIR, 'words', `${tok.cleanWord}.mp3`))) {
            missing.push(`story-word:${tok.cleanWord}`);
          }
        }
      }
    }

    const prompts = [
      'pop_intro',
      'blend_intro',
      'pick_picture',
      'build_intro',
      'heart_intro',
      'book_intro',
      'great_job',
      'you_did_it',
      'try_again',
    ];
    for (const pr of prompts) {
      if (!fs.existsSync(path.join(AUDIO_DIR, 'prompts', `${pr}.mp3`))) {
        missing.push(`prompt:${pr}`);
      }
    }

    for (const unit of UNITS) {
      const qs = STORY_QUIZZES[unit.id] ?? [];
      expect(qs.length, `Missing story quiz for ${unit.id}`).toBeGreaterThanOrEqual(2);
      for (const q of qs) {
        if (!fs.existsSync(path.join(AUDIO_DIR, 'quiz', `${q.id}.mp3`))) {
          missing.push(`quiz:${q.id}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('every RAZ Level A-F sight word, default custom word, and all 26 alphabet phonemes have MP3s on disk', () => {
    for (const deck of RAZ_DECKS) {
      expect(deck.words).toHaveLength(16);
      for (const w of deck.words) {
        const key = w.toLowerCase();
        expect(fs.existsSync(path.join(AUDIO_DIR, 'words', `${key}.mp3`)), `Missing RAZ word: ${key}`).toBe(true);
      }
    }
    for (const w of ['jump', 'duck', 'play', 'look', 'come']) {
      expect(fs.existsSync(path.join(AUDIO_DIR, 'words', `${w}.mp3`)), `Missing custom RAZ word: ${w}`).toBe(true);
    }
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
      expect(fs.existsSync(path.join(AUDIO_DIR, 'phonemes', `${ch}.mp3`)), `Missing alphabet phoneme: ${ch}`).toBe(true);
    }
    expect(splitIntoSoundChunks('ship')).toEqual(['sh', 'i', 'p']);
    expect(splitIntoSoundChunks('star')).toEqual(['s', 't', 'ar']);
    expect(splitIntoSoundChunks('moon')).toEqual(['m', 'oo', 'n']);
  });

  it('every illustration key referenced in units maps to an existing gouache JPG', () => {
    const illSource = fs.readFileSync(path.join(ROOT, 'src/components/Illustrations.tsx'), 'utf8');
    const keys = new Set<string>();
    for (const unit of UNITS) {
      keys.add(unit.mascot);
      unit.words.forEach((w) => keys.add(w.illustration));
      unit.story.forEach((p) => keys.add(p.scene));
    }

    for (const key of keys) {
      const match = illSource.match(new RegExp(`\\b${key}:\\s*'images/([^']+)'`));
      expect(match, `Missing STORYBOOK_ART entry for "${key}"`).not.toBeNull();
      const file = match![1];
      const fullPath = path.join(IMG_DIR, file);
      expect(fs.existsSync(fullPath), `Missing image file: ${fullPath}`).toBe(true);
      expect(fs.statSync(fullPath).size).toBeGreaterThan(20_000);
    }

    // Regression invariant: within any unit, every word must map to a DISTINCT image file (prevents duplicate kite/line choices!)
    for (const unit of UNITS) {
      const seenFiles = new Map<string, string>();
      for (const w of unit.words) {
        const match = illSource.match(new RegExp(`\\b${w.illustration}:\\s*'images/([^']+)'`));
        const file = match![1];
        expect(
          seenFiles.has(file),
          `Duplicate word illustration in ${unit.id}: "${w.word}" and "${seenFiles.get(file)}" both use "${file}"`
        ).toBe(false);
        seenFiles.set(file, w.word);
      }
    }
  });

  it('contains ZERO Chinese characters and ZERO system emojis across all UI source files', () => {
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(full);
        } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          srcFiles.push(full);
        }
      }
    };
    walk(path.join(ROOT, 'src'));
    srcFiles.push(path.join(ROOT, 'index.html'));

    for (const f of srcFiles) {
      const content = fs.readFileSync(f, 'utf8');
      expect(content).not.toMatch(/[\u4e00-\u9fff]/);
      expect(content).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    }
  });
});
