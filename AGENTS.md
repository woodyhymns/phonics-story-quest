---
description: Mandatory release quality gates, audio/TTS rules, and Science-of-Reading UI invariants for Phonics Story Quest.
---

# Phonics Story Quest — Project Rules

## 1. Mandatory Release Quality Gate
- **Always run `npm run verify` before pushing or telling the user a change is ready.**
  `npm run verify` runs `check:audio` (Audio Quality & SHA-256 Ear-Verification Manifest Gate), `test:ut` (Vitest + invariants), `tsc -b && vite build` (with auto-versioned `dist/sw.js`), and production-preview E2E (`tests/e2e.spec.mjs`).
- **Mandatory Audio Pronunciation Gate:** Whenever ANY MP3 in `public/audio/` is added or modified, you MUST listen to it by ear (`read_file` on the MP3) to verify accurate US English pronunciation (no French/German misreads, no wrong vowel length, no trailing vowel bleed), then run `node scripts/check_audio_gate.mjs --sign` to update `public/audio/verified_manifest.json`. CI will automatically block deploy if any audio file fails duration/loudness bounds or lacks an ear-verified SHA-256 signature.
- **Zero-tolerance E2E assertions:**
  - 0 `console.error`, 0 `pageerror`, 0 failed network requests (`>= 400`), 0 broken images.
  - 0 `window.speechSynthesis.speak` robotic fallbacks.
  - Clean layout geometry at `1280×800`, `1024×768`, and `390×844` (no horizontal overflow, no clipped `<header>` buttons, no `<main>` occlusion under sticky header, every modal Close button reachable on 390px mobile).
- **Visual verification:** Whenever UI/layout changes, inspect the generated screenshots in `tests/screenshots/` before reporting done.
- **Bug-fix discipline:** For any non-trivial state, navigation, timer, or async change, run an independent read-only audit subagent for races/leaks, and add a permanent regression test for every bug fixed.
- **PWA cache & offline audio:** Never revert `swCacheVersionPlugin` in `vite.config.ts`. In `public/sw.js`, only call `cache.put()` when `res.status === 200` (never on HTTP `206` partial range responses).

## 2. Audio & TTS Invariants
- Generate all speech MP3s strictly with monolingual **`en-US-AvaNeural`** via `msedge-tts` (never macOS `say`, never `en-US-AvaMultilingualNeural`).
- Trim dead trailing silence with `ffmpeg` (`areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-55dB,areverse`) so clips stay crisp without cutting natural decay.
- Every curriculum word, story token, Heart Word, RAZ deck word, default custom RAZ word, and all 26 alphabet + target digraph/vowel-team phonemes must have a verified MP3 on disk in `public/audio/`.

## 3. Curriculum, Typography & UI Invariants
- **100% English-only UI:** Zero Chinese characters and zero system emojis anywhere in `src/` or `index.html` (enforced by UT). Communicate with the user in concise Chinese.
- **Consistent literacy font:** Use `font-literacy` (SIL Andika single-story `a`/`g`) on ALL letter bubbles, blending tiles, sound boxes, and word cards across every stage — never mix `font-display` double-story `a` on learning letters.
- **Unique word illustrations:** Within any unit, every word in `unit.words` must map to a distinct image file (enforced by UT so Blend choices never show duplicate pictures).
- **Safe modals:** Every modal must use `max-h-[90vh] overflow-y-auto`, backdrop click-to-close, and keep its Close button visible on `390×844` mobile.
- **Science of Reading:**
  - Decode-First in `BlendingTrain`: hide picture choices until the child blends the word.
  - `Heart Words` must contain only genuinely irregular words (at least one `isHeart: true` part); regular VC/CVC words stay `type: 'cvc'`.
  - Do **not** add pictures to RAZ Sight Word cards (prevents picture-guessing; prioritize orthographic mapping).
- **Navigation & Accessibility:**
  - Keep all 8 units unlocked on the bookshelf and preserve free stage navigation / Skip buttons.
  - Inside lessons, keep the `<header>` focused (`Map` + 4-stage stepper + stars) so it never clips on mobile/tablet.
