import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const OUT_DIR = path.join(BASE_DIR, 'public', 'audio', 'phonemes');

const VOICE = 'en-US-AvaMultilingualNeural';

// Extract pure, natural American English phonemes from slow real words spoken by AnaNeural!
// Each entry: { word, durationSec, rate }
// Leading silence is stripped first, then we keep [0 .. durationSec] with a smooth fade-out.
const PHONEME_SPECS = {
  // Short vowels
  a: { word: 'add', durationSec: 0.20, rate: '-35%' },
  i: { word: 'in', durationSec: 0.16, rate: '-35%' },
  o: { word: 'odd', durationSec: 0.22, rate: '-35%' },
  u: { word: 'up', durationSec: 0.17, rate: '-35%' },
  // Continuants (zero schwa tail!)
  s: { word: 'sun', durationSec: 0.19, rate: '-35%' },
  f: { word: 'fun', durationSec: 0.17, rate: '-35%' },
  m: { word: 'mat', durationSec: 0.14, rate: '-35%' },
  n: { word: 'nap', durationSec: 0.14, rate: '-35%' },
  l: { word: 'log', durationSec: 0.15, rate: '-35%' },
  r: { word: 'run', durationSec: 0.16, rate: '-35%' },
  h: { word: 'hat', durationSec: 0.14, rate: '-35%' },
  w: { word: 'win', durationSec: 0.15, rate: '-35%' },
  // Plosives (crisp short release from real CVC words with neutral 'u' /ʌ/ vowel)
  b: { word: 'but', durationSec: 0.15, rate: '-30%' },
  c: { word: 'cut', durationSec: 0.14, rate: '-30%' },
  d: { word: 'duck', durationSec: 0.15, rate: '-30%' },
  g: { word: 'gum', durationSec: 0.15, rate: '-30%' },
  p: { word: 'pup', durationSec: 0.14, rate: '-30%' },
  t: { word: 'tub', durationSec: 0.14, rate: '-30%' },
};

async function generateOne(tts, key, spec) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const rawPath = path.join(OUT_DIR, `${key}.raw.mp3`);
  const outPath = path.join(OUT_DIR, `${key}.mp3`);

  const { audioStream } = tts.toStream(spec.word, { rate: spec.rate });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(rawPath);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });

  const fadeStart = Math.max(0.02, spec.durationSec - 0.045);
  const filter = [
    'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB',
    `atrim=0:${spec.durationSec}`,
    `afade=t=out:st=${fadeStart.toFixed(3)}:d=0.045`,
    'loudnorm=I=-16:TP=-1.5:LRA=11',
  ].join(',');

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', rawPath,
    '-af', filter,
    '-codec:a', 'libmp3lame', '-qscale:a', '3',
    outPath,
  ]);
  fs.unlinkSync(rawPath);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  for (const [key, spec] of Object.entries(PHONEME_SPECS)) {
    process.stdout.write(`${key} `);
    await generateOne(tts, key, spec);
  }
  console.log('\nDone generating all 18 pure phonemes!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
