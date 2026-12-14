import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');

// Microsoft's flagship ultra-natural American English female voice (warm, lifelike storyteller)
const VOICE = 'en-US-AvaMultilingualNeural';

// Careful phonetic spellings so Neural TTS pronounces pure phonics letter sounds (not letter names!)
// Note: Edge Neural TTS consumer endpoint ignores <phoneme> SSML tags, so natural phonetic text works best.
const PHONEME_TEXTS = {
  a: 'aah',   // /æ/ -> we will test & verify, or use 'aa' / 'at' trimmed!
  i: 'ih',    // /ɪ/
  o: 'ah',    // /ɑ/
  u: 'uh',    // /ʌ/
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  f: 'fff',
  g: 'guh',
  h: 'huh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  p: 'puh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  w: 'wuh',
};

const WORDS = [
  'cat', 'mat', 'sat', 'fat', 'hat', 'nap',
  'a', 'the', 'on', 'in',
  'pig', 'big', 'dig', 'sit', 'win', 'pit',
  'is', 'can',
  'dog', 'log', 'hot', 'sun', 'run', 'fun',
  'and',
];

const SENTENCES = {
  u1_p1: 'A fat cat in a hat.',
  u1_p2: 'The cat sat on a mat.',
  u1_p3: 'Nap, fat cat, nap!',
  u2_p1: 'The pig is big.',
  u2_p2: 'The big pig can dig a pit.',
  u2_p3: 'Sit in the pit! The big pig can win!',
  u3_p1: 'The sun is hot.',
  u3_p2: 'The dog is on a log.',
  u3_p3: 'Run, dog, run! The sun is fun!',
};

async function synth(tts, text, outPath, rate = '-8%') {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpPath = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream(text, { rate });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(tmpPath);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });

  // Trim leading/trailing silence and normalize loudness with ffmpeg
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', tmpPath,
    '-af', 'silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '3',
    outPath,
  ]);
  fs.unlinkSync(tmpPath);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  console.log(`Generating natural neural audio with ${VOICE}...`);

  console.log('1/2 Words...');
  for (const word of WORDS) {
    // Speak "a" cleanly as the article "a" (short uh)
    const spoken = word === 'a' ? 'uh' : word;
    await synth(tts, spoken, path.join(AUDIO_DIR, 'words', `${word}.mp3`), '-8%');
  }

  console.log('2/2 Sentences...');
  for (const [sid, sentence] of Object.entries(SENTENCES)) {
    await synth(tts, sentence, path.join(AUDIO_DIR, 'sentences', `${sid}.mp3`), '-8%');
  }

  console.log('All neural MP3 files generated successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
