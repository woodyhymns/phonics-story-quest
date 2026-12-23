import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');

const VOICE = 'en-US-AvaNeural';

const QUIZZES_SRC = fs.readFileSync(path.join(BASE_DIR, 'src', 'data', 'storyQuizzes.ts'), 'utf8');
const CHALLENGE_SRC = fs.readFileSync(path.join(BASE_DIR, 'src', 'components', 'ChallengeModal.tsx'), 'utf8');

function extractQuizChoices() {
  const items = [];
  const blockRe = /id:\s*'(u\d+_q\d+)'[\s\S]*?choices:\s*\[([^\]]+)\]/g;
  for (const m of QUIZZES_SRC.matchAll(blockRe)) {
    const id = m[1];
    const rawChoices = m[2];
    const choices = [...rawChoices.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) =>
      c[1].replace(/\\'/g, "'")
    );
    choices.forEach((text, idx) => {
      items.push({ id: `${id}_c${idx}`, text });
    });
  }
  return items;
}

function extractClozeItems() {
  const items = [];
  const re = /\{\s*id:\s*'(c\d+)',\s*before:\s*'([^']+)',\s*after:\s*'([^']+)',\s*answer:\s*'([^']+)'/g;
  for (const m of CHALLENGE_SRC.matchAll(re)) {
    const [, id, before, after, answer] = m;
    const afterSep = /^[!?.]/.test(after) ? after : ` ${after}`;
    const fullSentence = `${before} ${answer}${afterSep}`;
    const promptSentence = `${before} ... blank ...${afterSep}`;
    items.push({ id, fullSentence, promptSentence });
  }
  return items;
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
  const quizChoices = extractQuizChoices();
  const clozeItems = extractClozeItems();
  console.log(`Found ${quizChoices.length} quiz choices and ${clozeItems.length} cloze items.`);

  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  console.log('1/3 Generating Story Quiz Choice MP3s...');
  for (const item of quizChoices) {
    const outPath = path.join(AUDIO_DIR, 'quiz_choices', `${item.id}.mp3`);
    if (fs.existsSync(outPath)) continue;
    process.stdout.write(`${item.id} `);
    await synthClean(tts, `${item.text}.`, outPath, '-4%');
  }

  console.log('\n2/3 Generating Challenge Cloze Full-Sentence MP3s...');
  for (const item of clozeItems) {
    const outPath = path.join(AUDIO_DIR, 'sentences', `cloze_${item.id}.mp3`);
    if (fs.existsSync(outPath)) continue;
    process.stdout.write(`cloze_${item.id} `);
    await synthClean(tts, item.fullSentence, outPath, '-6%');
  }

  console.log('\n3/3 Generating Challenge Cloze Prompt MP3s...');
  for (const item of clozeItems) {
    const outPath = path.join(AUDIO_DIR, 'challenge', `${item.id}_prompt.mp3`);
    if (fs.existsSync(outPath)) continue;
    process.stdout.write(`${item.id}_prompt `);
    await synthClean(tts, item.promptSentence, outPath, '-6%');
  }

  console.log('\nDone generating all 100% studio neural audio!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
