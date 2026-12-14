import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');

const VOICE = 'en-US-AvaNeural';

// New phoneme / digraph / vowel-team / r-controlled slices from slow real US English words!
const NEW_PHONEMES = {
  sh: { word: 'ship', durationSec: 0.22, rate: '-35%' },
  ch: { word: 'chip', durationSec: 0.16, rate: '-35%' },
  th: { word: 'thin', durationSec: 0.20, rate: '-35%' },
  ee: { word: 'eel', durationSec: 0.22, rate: '-35%' },
  oo: { word: 'ooze', durationSec: 0.24, rate: '-35%' },
  ar: { word: 'are', durationSec: 0.28, rate: '-25%' },
  or: { word: 'or', durationSec: 0.28, rate: '-25%' },
  a_long: { word: 'ate', durationSec: 0.22, rate: '-35%' },
  i_long: { word: 'ice', durationSec: 0.22, rate: '-35%' },
  k: { word: 'cut', durationSec: 0.14, rate: '-30%' },
  z: { word: 'zoo', durationSec: 0.19, rate: '-35%' },
};

const NEW_WORDS = [
  // Unit 5
  'fish', 'ship', 'shop', 'chip', 'chat', 'moth', 'with', 'she', 'too', 'wish',
  // Unit 6
  'cake', 'bake', 'lake', 'bike', 'kite', 'line', 'my', 'by', 'to', 'we', 'ride', 'mom', 'take', 'came', 'like',
  // Unit 7
  'bee', 'tree', 'seed', 'moon', 'boot', 'zoo', 'look', 'up', 'you', 'see', 'zoom', 'soon', 'sleep',
  // Unit 8
  'car', 'star', 'farm', 'barn', 'corn', 'fork', 'go', 'are', 'eat', 'it', 'dark', 'under',
];

const NEW_SENTENCES = {
  u5_p1: 'A big ship is at the shop.',
  u5_p2: 'A red fish is on the ship!',
  u5_p3: 'A moth sat on the ship, too.',
  u5_p4: 'The fish and the moth can chat!',
  u5_p5: 'She has a chip for the moth.',
  u5_p6: 'Wish, fish, wish! Fun with the moth!',
  u6_p1: 'We ride a bike to the lake.',
  u6_p2: 'My red kite is on a line!',
  u6_p3: 'Mom can bake a big cake.',
  u6_p4: 'Take the cake by the lake!',
  u6_p5: 'A frog came to the cake!',
  u6_p6: 'We like cake by the lake!',
  u7_p1: 'Look up! A bee is in the tree.',
  u7_p2: 'The bee can see a big seed.',
  u7_p3: 'Zoom! The bee sat on a boot!',
  u7_p4: 'Can you see the zoo, bee?',
  u7_p5: 'Soon the big moon is up.',
  u7_p6: 'Sleep, bee, sleep in the tree!',
  u8_p1: 'We go in a red car to the farm.',
  u8_p2: 'Look at the big red barn!',
  u8_p3: 'The pig and dog eat corn.',
  u8_p4: 'A cat has a fork by the barn.',
  u8_p5: 'It is dark! Look at the big star!',
  u8_p6: 'We are at the farm under a star!',
};

async function synthClean(tts, text, outPath, rate = '-5%') {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const raw = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream(text, { rate });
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
    '-af', 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-55dB,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '2',
    outPath,
  ]);
  fs.unlinkSync(raw);
}

async function synthPhoneme(tts, key, spec) {
  const outPath = path.join(AUDIO_DIR, 'phonemes', `${key}.mp3`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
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
  const filter = [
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

  console.log('1/3 New phonemes & digraphs...');
  for (const [k, spec] of Object.entries(NEW_PHONEMES)) {
    process.stdout.write(`${k} `);
    await synthPhoneme(tts, k, spec);
  }

  console.log('\n2/3 New words...');
  for (const w of NEW_WORDS) {
    process.stdout.write(`${w} `);
    await synthClean(tts, `${w}.`, path.join(AUDIO_DIR, 'words', `${w}.mp3`), '-4%');
  }

  console.log('\n3/3 New sentences...');
  for (const [id, sent] of Object.entries(NEW_SENTENCES)) {
    process.stdout.write(`${id} `);
    await synthClean(tts, sent, path.join(AUDIO_DIR, 'sentences', `${id}.mp3`), '-6%');
  }

  console.log('\nDone generating all Units 5-8 audio!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
