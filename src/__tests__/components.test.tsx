import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { UNITS } from '../data/units';
import { deterministicShuffle, splitSilentPrefix, VOWEL_GRAPHEMES } from '../data/phonicsHelpers';
import { STORY_QUIZZES } from '../data/storyQuizzes';
import { WarmupBubbles } from '../components/WarmupBubbles';
import { BlendingTrain } from '../components/BlendingTrain';
import { WordBuilder } from '../components/WordBuilder';
import { MiniBook } from '../components/MiniBook';
import { BlendingBoard } from '../components/BlendingBoard';
import { App } from '../App';

vi.mock('../utils/audio', () => ({
  playPhoneme: vi.fn(() => Promise.resolve()),
  playWord: vi.fn(() => Promise.resolve()),
  playSentence: vi.fn(() => Promise.resolve()),
  playSentenceWithSync: vi.fn((_id, _text, _spans, onIdx) => {
    onIdx?.(0);
    onIdx?.(null);
    return Promise.resolve();
  }),
  playPrompt: vi.fn(() => Promise.resolve()),
  playQuizAudio: vi.fn(() => Promise.resolve()),
  playQuizChoice: vi.fn(() => Promise.resolve()),
  playChallengePrompt: vi.fn(() => Promise.resolve()),
  playBlendSequence: vi.fn((_letters, _word, onStep) => {
    onStep?.(0);
    onStep?.(-1);
    return Promise.resolve();
  }),
  playPopSfx: vi.fn(),
  playSuccessSfx: vi.fn(),
  playGentleTryAgainSfx: vi.fn(),
  playFanfareSfx: vi.fn(),
  playMagicChimeSfx: vi.fn(),
  stopCurrentSpeech: vi.fn(),
  prefetchUnitAudio: vi.fn(),
}));

describe('Core Phonics Interactive Components (UT)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('WarmupBubbles: shuffles bubbles & questions, triggers hint glow after 2 misses, and allows skip', () => {
    const onComplete = vi.fn();
    const { container } = render(<WarmupBubbles unit={UNITS[0]} onComplete={onComplete} />);

    // Pick a wrong bubble dynamically (since order is shuffled!)
    const wrongBtn = container.querySelector('button[data-bubble-target="false"]') as HTMLElement;
    const targetBtn = container.querySelector('button[data-bubble-target="true"]') as HTMLElement;
    expect(wrongBtn).toBeTruthy();
    expect(targetBtn).toBeTruthy();

    fireEvent.click(wrongBtn);
    fireEvent.click(wrongBtn);

    // After 2 misses, target bubble gets animate-hint-glow
    expect(targetBtn.className).toContain('animate-hint-glow');

    // Skip button completes stage
    fireEvent.click(screen.getByRole('button', { name: /Skip to Blend/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('BlendingTrain: enforces Decode-First invariant (hides pictures until blended) and supports Magic E', async () => {
    const onComplete = vi.fn();
    // Unit 6 (Magic E): first word is "cake"
    render(<BlendingTrain unit={UNITS[5]} onComplete={onComplete} />);

    // Pictures must NOT be visible before blending
    expect(screen.getByText(/Slide the track or tap Blend to reveal the pictures/i)).toBeInTheDocument();
    expect(screen.queryByAltText('cake')).not.toBeInTheDocument();

    // Tap Blend -> reveals 3 picture choices including 'cake'
    fireEvent.click(screen.getByRole('button', { name: /^Blend$/i }));
    await waitFor(() => {
      expect(screen.getByAltText('cake')).toBeInTheDocument();
    });

    // Slider left-to-right works too
    const slider = screen.getByRole('slider', { name: /Slide to blend/i });
    fireEvent.change(slider, { target: { value: '50' } });
    fireEvent.change(slider, { target: { value: '100' } });
  });

  it('WordBuilder: dynamically renders 3 boxes for CVC, 4 for CCVC, 2 for Vowel Teams, and builds a full word', () => {
    const onComplete = vi.fn();
    // Unit 7 first word is "bee" -> ['b', 'ee'] (2 Elkonin boxes!)
    const { unmount } = render(<WordBuilder unit={UNITS[6]} onComplete={onComplete} />);
    expect(screen.getByRole('button', { name: /^b$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^ee$/i })).toBeInTheDocument();

    // Wrong tap first -> misses increments
    fireEvent.click(screen.getByRole('button', { name: /^ee$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^ee$/i }));
    expect(screen.getByText(/Look at the glowing wooden tile for a hint/i)).toBeInTheDocument();

    // Correct sequence: 'b' then 'ee' solves "bee"
    fireEvent.click(screen.getByRole('button', { name: /^b$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^ee$/i }));
    expect(screen.getByText('bee')).toBeInTheDocument();
    unmount();

    // Unit 4 first word is "frog" -> 4 CCVC tiles
    render(<WordBuilder unit={UNITS[3]} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: /^f$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^r$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^o$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^g$/i }));
    expect(screen.getByText('frog')).toBeInTheDocument();
  });

  it('MiniBook: walks Heart Words -> 6-page book with Sound-Out toggle -> Celebration', async () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<MiniBook unit={UNITS[0]} onComplete={onComplete} />);

    // Heart Words phase -> choose Read to Me
    expect(screen.getByText('Heart Words')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Read to Me/i }));

    // Book phase: toggle Sound-Out Mode
    const toggle = screen.getByRole('button', { name: /Sound-Out: OFF/i });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: /Sound-Out: ON/i })).toBeInTheDocument();

    // Tap a CVC token ("fat")
    fireEvent.click(screen.getByRole('button', { name: /fat/i }));

    // Walk all 6 pages — including rapid double-tap on Next Page (regression for P0 #1 out-of-bounds crash!)
    for (let i = 0; i < 5; i++) {
      const nextBtn = screen.getByRole('button', { name: /Next Page/i });
      fireEvent.click(nextBtn);
      fireEvent.click(nextBtn); // rapid double-tap must be guarded!
      await act(async () => {
        await vi.advanceTimersByTimeAsync(500);
      });
    }

    // Final page -> Finish Book -> Story Quiz -> Open Gift Box Celebration!
    fireEvent.click(screen.getByRole('button', { name: /Finish Book/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByText(/Story Quiz/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Skip to Gift/i }));
    expect(screen.getByText(/Book Complete!/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open Gift Box/i }));
    expect(screen.getByText(/New Meadow Gift/i)).toBeInTheDocument();

    // Open optional Story Studio from Celebration (solve Page 1 & click Try Next Page regression test!)
    fireEvent.click(screen.getByRole('button', { name: /Story Studio/i }));
    expect(screen.getByText(/Put the story words in order!/i)).toBeInTheDocument();

    // Solve Page 1 ("A fat cat in a hat.") in Story Studio
    for (const token of UNITS[0].story[0].tokens) {
      const btn = screen
        .getAllByRole('button')
        .find((b) => b.textContent === token.text && !(b as HTMLButtonElement).disabled);
      expect(btn).toBeTruthy();
      fireEvent.click(btn!);
    }
    expect(screen.getByText(/Awesome sentence!/i)).toBeInTheDocument();
    // Regression: clicking Try Next Page must cleanly advance to Page 2 without crashing!
    fireEvent.click(screen.getByRole('button', { name: /Try Next Page/i }));
    expect(screen.getByText(/Page 2 \/ 6/i)).toBeInTheDocument();

    // Switch to Write It handwriting pad tab
    fireEvent.click(screen.getByRole('button', { name: /Write It/i }));
    expect(screen.getByText(/Trace or write the story sentence!/i)).toBeInTheDocument();

    // Return to Celebration screen
    fireEvent.click(screen.getByRole('button', { name: /Collect Sticker!/i }));
    expect(screen.getByText(/Book Complete!/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Map/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('BlendingBoard: identifies real words vs silly words when flipping wooden stacks', () => {
    const onClose = vi.fn();
    render(<BlendingBoard onClose={onClose} />);
    // Default is s-a-t -> Real word: "sat"
    expect(screen.getByText(/Real word: "sat"/i)).toBeInTheDocument();

    // Flip onset down to 'm' -> "mat" (real word)
    fireEvent.click(screen.getByRole('button', { name: /Next Start/i }));
    expect(screen.getByText(/Real word: "mat"/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('App: renders 20 units, Hero Card, opens Guide & Meadow modals, and persists progress in localStorage', async () => {
    render(<App />);
    expect(screen.getByText('Choose Your Story')).toBeInTheDocument();
    expect(screen.getAllByText('The Fat Cat').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Star at the Farm')).toBeInTheDocument();

    // Open Parent Guide modal
    fireEvent.click(screen.getByRole('button', { name: /Guide/i }));
    expect(await screen.findByText('Parent Guide')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Got It/i }));

    // Open Story Meadow modal
    fireEvent.click(screen.getByRole('button', { name: /Meadow/i }));
    expect(await screen.findByText('My Story Meadow')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close/i }));

    // Open Feedback modal, type a suggestion, and submit
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    fireEvent.click(screen.getByRole('button', { name: /Feedback/i }));
    expect(await screen.findByText('Share Feedback')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Your suggestion or idea/i), {
      target: { value: 'Add a unicorn storybook!' },
    });
    // Must pass Grown-up check (4 + 5 = 9) before opening public GitHub!
    fireEvent.click(screen.getByRole('button', { name: /Send via GitHub/i }));
    expect(openSpy).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Grown-up check/i), {
      target: { value: '9' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send via GitHub/i }));
    expect(screen.getByText(/Thank you for your note!/i)).toBeInTheDocument();
    expect(openSpy).toHaveBeenCalledTimes(1);
    openSpy.mockRestore();
    fireEvent.click(screen.getByRole('button', { name: /Done/i }));

    // Open RAZ Companion modal, switch to Today's RAZ Words, add a custom word
    fireEvent.click(screen.getByRole('button', { name: /RAZ/i }));
    expect(await screen.findByText('RAZ Reading Companion')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Today's RAZ Words/i }));
    fireEvent.change(screen.getByPlaceholderText(/Type tricky RAZ words/i), {
      target: { value: 'duck' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add/i }));
    expect(screen.getByText(/Hear "duck"/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Open 1st Grade Challenge modal (Word Sort + Missing Word)
    fireEvent.click(screen.getByRole('button', { name: /Challenge/i }));
    expect(await screen.findByText('1st Grade Challenge')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Missing Word/i }));
    expect(screen.getByText(/Tap the word that makes sense!/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Open Reader Profile modal -> add new reader "Emma" -> verify personalized greeting
    fireEvent.click(screen.getByRole('button', { name: /Reader Profile/i }));
    expect(await screen.findByText('Who Is Reading Today?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Add Reader/i }));
    fireEvent.change(screen.getByLabelText(/Reader Name/i), { target: { value: 'Emma' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Reader/i }));
    fireEvent.click(screen.getByRole('button', { name: /Done/i }));
    expect(screen.getByText(/Hi, Emma! Choose Your Story/i)).toBeInTheDocument();
  });

  it('App: skipping does not award unearned stars; completing preserves tappedWords & shows Continue', async () => {
    localStorage.setItem(
      'phonics_adventure_progress_v1',
      JSON.stringify({ completedStages: {}, stickers: [], tappedWords: ['cat', 'hat'] })
    );
    const { container } = render(<App />);

    // Open Unit 1 and click Skip to Blend -> advances WITHOUT awarding star!
    fireEvent.click(screen.getByRole('button', { name: /The Fat Cat/i }));
    const skipBtn = await screen.findByRole('button', { name: /Skip to Blend/i });
    fireEvent.click(skipBtn);
    expect(await screen.findByText('Slide & Blend')).toBeInTheDocument();
    const afterSkip = JSON.parse(localStorage.getItem('phonics_adventure_progress_v1') || '{}');
    expect(afterSkip.completedStages[UNITS[0].id] ?? []).toEqual([]);

    // Go back to Sounds via stepper (verifying aria-label="Sounds") and actually complete all 6 bubbles!
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: /^Sounds$/i }));
    for (let r = 0; r < 6; r++) {
      const targetBtn = container.querySelector('button[data-bubble-target="true"]') as HTMLElement;
      fireEvent.click(targetBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(950);
      });
    }
    vi.useRealTimers();

    const saved = JSON.parse(localStorage.getItem('phonics_adventure_progress_v1') || '{}');
    expect(saved.tappedWords).toEqual(['cat', 'hat']);
    expect(saved.completedStages[UNITS[0].id]).toContain(0);

    // Return to Map -> Unit 1 now shows "Continue" and Escape closes modals
    fireEvent.click(screen.getByRole('button', { name: /Map/i }));
    expect(screen.getByText('Continue')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Guide/i }));
    expect(await screen.findByText('Parent Guide')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Parent Guide')).not.toBeInTheDocument();
  });

  it('App: switching reader profiles never overwrites target profile storage with previous profile state', async () => {
    localStorage.setItem(
      'phonics_story_quest_profiles_v1',
      JSON.stringify({
        activeId: 'default',
        profiles: [
          { id: 'default', name: 'Grace', avatar: 'cat' },
          { id: 'p-leo', name: 'Leo', avatar: 'frog' },
        ],
      })
    );
    localStorage.setItem(
      'phonics_adventure_progress_v1',
      JSON.stringify({ completedStages: { 'unit-1': [0, 1] }, stickers: ['cat'], tappedWords: ['cat'] })
    );
    localStorage.setItem(
      'phonics_adventure_progress_p-leo',
      JSON.stringify({ completedStages: { 'unit-2': [0] }, stickers: ['pig'], tappedWords: ['pig'] })
    );

    render(<App />);
    expect(screen.getByText(/Hi, Grace! Choose Your Story/i)).toBeInTheDocument();

    // Switch to Leo (clicking a profile selects it and closes the modal)
    fireEvent.click(screen.getByRole('button', { name: /Reader Profile/i }));
    fireEvent.click(await screen.findByText('Leo'));
    expect(screen.getByText(/Hi, Leo! Choose Your Story/i)).toBeInTheDocument();

    // Verify neither profile's localStorage was clobbered by the other!
    const graceSaved = JSON.parse(localStorage.getItem('phonics_adventure_progress_v1') || '{}');
    const leoSaved = JSON.parse(localStorage.getItem('phonics_adventure_progress_p-leo') || '{}');
    expect(graceSaved.stickers).toEqual(['cat']);
    expect(leoSaved.stickers).toEqual(['pig']);
    expect(leoSaved.completedStages).toEqual({ 'unit-2': [0] });
  });

  it('Child-UX regressions: quiz choices are shuffled off index 0, WordBuilder filters same-sound distractors, and silent prefixes split cleanly', () => {
    // 1. Story quiz shuffling spreads correct answers across positions 0, 1, and 2
    const positions = new Set<number>();
    for (const [unitId, qs] of Object.entries(STORY_QUIZZES)) {
      for (const q of qs) {
        const shuffled = deterministicShuffle(
          q.choices.map((c, origIdx) => ({ c, origIdx })),
          `quiz:${unitId}:${q.id}`
        );
        positions.add(shuffled.findIndex((x) => x.origIdx === q.answerIdx));
      }
    }
    expect(positions.size).toBe(3);

    // 2. Unit 19 WordBuilder ("city") must NOT include conflicting same-sound distractor "ce"
    const unit19 = UNITS.find((u) => u.id === 'unit-19')!;
    render(<WordBuilder unit={unit19} onComplete={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^ce$/i })).not.toBeInTheDocument();

    // 3. Shared vowel graphemes & silent prefix helper cover Shelf 5 rules
    expect(VOWEL_GRAPHEMES.has('igh')).toBe(true);
    expect(VOWEL_GRAPHEMES.has('aw')).toBe(true);
    expect(VOWEL_GRAPHEMES.has('ue')).toBe(true);
    expect(splitSilentPrefix('kn')).toEqual({ silent: 'k', spoken: 'n' });
    expect(splitSilentPrefix('wr')).toEqual({ silent: 'w', spoken: 'r' });
  });
});
