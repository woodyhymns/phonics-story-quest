import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');

const VOICE = 'en-US-AvaNeural';

const MISSING_WORDS = ['jump', 'duck'];

// Complete remaining alphabet + RAZ Level D-F digraph/vowel-team phonemes!
const MISSING_PHONEMES = {
  j: { word: 'jump', durationSec: 0.14, rate: '-35%' },
  q: { word: 'quick', durationSec: 0.18, rate: '-35%' },
  v: { word: 'van', durationSec: 0.16, rate: '-35%' },
  x: { word: 'box', durationSec: 0.24, rate: '-35%', fromEnd: true }, // /ks/
  y: { word: 'yes', durationSec: 0.14, rate: '-35%' },
  wh: { word: 'win', durationSec: 0.15, rate: '-35%' },
  ck: { word: 'cut', durationSec: 0.14, rate: '-30%' },
  ng: { word: 'sing', durationSec: 0.22, rate: '-35%', fromEnd: true },
  ea: { word: 'eel', durationSec: 0.22, rate: '-35%' },
  ai: { word: 'ate', durationSec: 0.22, rate: '-35%' },
  ay: { word: 'ate', durationSec: 0.22, rate: '-35%' },
  oa: { word: 'oak', durationSec: 0.22, rate: '-35%' },
  ow: { word: 'oak', durationSec: 0.22, rate: '-35%' },
  ou: { word: 'out', durationSec: 0.22, rate: '-35%' },
  oi: { word: 'oil', durationSec: 0.22, rate: '-35%' },
  oy: { word: 'oil', durationSec: 0.22, rate: '-35%' },
  er: { word: 'urn', durationSec: 0.22, rate: '-35%' },
  ir: { word: 'urn', durationSec: 0.22, rate: '-35%' },
  ur: { word: 'urn', durationSec: 0.22, rate: '-35%' },
};

async function synthWord(tts, word) {
  const outPath = path.join(AUDIO_DIR, 'words', `${word}.mp3`);
  const raw = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream(`${word}.`, { rate: '-4%' });
  await new Promise((res, rej) => {
    const ws = fs.createWriteStream(raw);
    audioStream.pipe(ws);
    ws.on('finish', res);
    ws.on('error', rej);
    audioStream.on('error', rej);
  });
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', raw,
    '-af', 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-55dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '2',
    outPath,
  ]);
  fs.unlinkSync(raw);
}

async function synthPhoneme(tts, key, spec) {
  const outPath = path.join(AUDIO_DIR, 'phonemes', `${key}.mp3`);
  const raw = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream(spec.word, { rate: spec.rate });
  await new Promise((res, rej) => {
    const ws = fs.createWriteStream(raw);
    audioStream.pipe(ws);
    ws.on('finish', res);
    ws.on('error', rej);
    audioStream.on('error', rej);
  });

  const fadeStart = Math.max(0.02, spec.durationSec - 0.045);
  const filter = spec.fromEnd
    ? [
        'areverse',
        'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-50dB',
        `atrim=0:${spec.durationSec}`,
        `afade=t=out:st=${fadeStart.toFixed(3)}:d=0.045`,
        'areverse',
        'loudnorm=I=-16:TP=-1.5:LRA=11',
      ].join(',')
    : [
        'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB',
        `atrim=0:${spec.durationSec}`,
        `afade=t=out:st=${fadeStart.toFixed(3)}:d=0.045`,
        'loudnorm=I=-16:TP=-1.5:LRA=11',
      ].join(',');

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', raw,
    '-af', filter,
    '-codec:a', 'libmp3lame', '-qscale:a', '3',
    outPath,
  ]);
  fs.unlinkSync(raw);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  console.log('1/2 Missing RAZ preset words...');
  for (const w of MISSING_WORDS) {
    process.stdout.write(`${w} `);
    await synthWord(tts, w);
  }
  console.log('\n2/2 All remaining alphabet & RAZ digraph phonemes...');
  for (const [k, spec] of Object.entries(MISSING_PHONEMES)) {
    process.stdout.write(`${k} `);
    await synthPhoneme(tts, k, spec);
  }
  console.log('\nDone!');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
