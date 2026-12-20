import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');
const TIMINGS_PATH = path.join(BASE_DIR, 'src', 'data', 'timings.json');

const VOICE = 'en-US-AvaNeural';

const UNITS_SRC = fs.readFileSync(path.join(BASE_DIR, 'src', 'data', 'units.ts'), 'utf8');
const QUIZZES_SRC = fs.readFileSync(path.join(BASE_DIR, 'src', 'data', 'storyQuizzes.ts'), 'utf8');

function extractMissingAssets() {
  const words = new Set();
  for (const m of UNITS_SRC.matchAll(/\b(?:word|cleanWord):\s*'([a-z]+)'/g)) {
    words.add(m[1]);
  }
  const missingWords = [...words]
    .filter((w) => !fs.existsSync(path.join(AUDIO_DIR, 'words', `${w}.mp3`)))
    .sort();

  const sentences = [];
  for (const m of UNITS_SRC.matchAll(/id:\s*'(u(?:17|18|19|20)_p\d)'[\s\S]*?sentence:\s*'([^']+)'/g)) {
    sentences.push({ id: m[1], sentence: m[2] });
  }

  const quizzes = [];
  for (const m of QUIZZES_SRC.matchAll(/id:\s*'(u(?:17|18|19|20)_q\d)'[\s\S]*?question:\s*'([^']+)'/g)) {
    quizzes.push({ id: m[1], question: m[2] });
  }

  return { missingWords, sentences, quizzes };
}

function probeDurationMs(filePath) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ])
    .toString()
    .trim();
  return Math.round(parseFloat(out) * 1000);
}

function buildProportionalTimings(sentence, totalMs) {
  const tokens = sentence.split(/\s+/).filter(Boolean);
  const weights = tokens.map((tok) => {
    const letters = tok.replace(/[^a-zA-Z]/g, '').length;
    const pause = /[.!?]$/.test(tok) ? 1.5 : /,$/.test(tok) ? 1.2 : 0;
    return Math.max(2, letters) + pause;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const usableMs = Math.max(400, totalMs - 80);
  let cursor = 30;
  return weights.map((w, i) => {
    const start = Math.round(cursor);
    const slice = (w / totalWeight) * usableMs;
    cursor += slice;
    const end = i === weights.length - 1 ? Math.max(start + 120, totalMs - 20) : Math.round(cursor);
    return [start, end];
  });
}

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

async function main() {
  const { missingWords, sentences, quizzes } = extractMissingAssets();
  console.log(`Missing words: ${missingWords.length}, sentences: ${sentences.length}, quizzes: ${quizzes.length}`);

  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  console.log('1/3 Generating missing word MP3s...');
  for (const w of missingWords) {
    process.stdout.write(`${w} `);
    await synthClean(tts, `${w}.`, path.join(AUDIO_DIR, 'words', `${w}.mp3`), '-4%');
  }

  console.log('\n2/3 Generating Shelf 5 sentence MP3s & karaoke timings...');
  const timings = JSON.parse(fs.readFileSync(TIMINGS_PATH, 'utf8'));
  for (const { id, sentence } of sentences) {
    const outPath = path.join(AUDIO_DIR, 'sentences', `${id}.mp3`);
    if (!fs.existsSync(outPath)) {
      process.stdout.write(`${id} `);
      await synthClean(tts, sentence, outPath, '-6%');
    }
    const durMs = probeDurationMs(outPath);
    timings[id] = buildProportionalTimings(sentence, durMs);
  }
  fs.writeFileSync(TIMINGS_PATH, JSON.stringify(timings, null, 2) + '\n', 'utf8');

  console.log('\n3/3 Generating Shelf 5 quiz MP3s...');
  for (const { id, question } of quizzes) {
    const outPath = path.join(AUDIO_DIR, 'quiz', `${id}.mp3`);
    if (!fs.existsSync(outPath)) {
      process.stdout.write(`${id} `);
      await synthClean(tts, question, outPath, '-5%');
    }
  }

  console.log('\nDone generating Shelf 5 audio & timings!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
