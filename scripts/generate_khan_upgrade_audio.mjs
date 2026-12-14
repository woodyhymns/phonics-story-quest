import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const ROOT = path.resolve('.');
const WORDS_DIR = path.join(ROOT, 'public/audio/words');
const SENTENCES_DIR = path.join(ROOT, 'public/audio/sentences');
const QUIZ_DIR = path.join(ROOT, 'public/audio/quiz');
const TIMINGS_PATH = path.join(ROOT, 'src/data/timings.json');

fs.mkdirSync(WORDS_DIR, { recursive: true });
fs.mkdirSync(SENTENCES_DIR, { recursive: true });
fs.mkdirSync(QUIZ_DIR, { recursive: true });

// Extract all clean words & Unit 9-10 sentences directly from units.ts & storyQuizzes.ts
const unitsSrc = fs.readFileSync(path.join(ROOT, 'src/data/units.ts'), 'utf8');
const quizSrc = fs.readFileSync(path.join(ROOT, 'src/data/storyQuizzes.ts'), 'utf8');

const wordSet = new Set();
for (const m of unitsSrc.matchAll(/(?:word|cleanWord):\s*'([a-z]+)'/g)) {
  wordSet.add(m[1]);
}

const sentences = [];
const pageRegex = /id:\s*'(u(?:9|10|11|12|13|14|15|16)_p\d)'[\s\S]*?sentence:\s*'([^']+)'/g;
for (const m of unitsSrc.matchAll(pageRegex)) {
  sentences.push({ id: m[1], text: m[2] });
}

const quizzes = [];
const quizRegex = /id:\s*'(u\d+_q\d)'[\s\S]*?question:\s*'([^']+)'/g;
for (const m of quizSrc.matchAll(quizRegex)) {
  quizzes.push({ id: m[1], text: m[2] });
}

async function synthToFile(tts, text, outPath, rate = '-4%') {
  const tmpRaw = `${outPath}.raw.mp3`;
  const { audioStream } = tts.toStream(text, { rate });
  const chunks = [];
  await new Promise((res, rej) => {
    audioStream.on('data', (d) => chunks.push(d));
    audioStream.on('end', res);
    audioStream.on('error', rej);
  });
  fs.writeFileSync(tmpRaw, Buffer.concat(chunks));
  // Gentle silence trim keeping 0.12s natural decay
  execSync(
    `ffmpeg -y -i "${tmpRaw}" -af "silenceremove=start_periods=1:start_silence=0.01:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-55dB,areverse" "${outPath}"`,
    { stdio: 'ignore' }
  );
  fs.unlinkSync(tmpRaw);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-AvaNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  // 1. Missing words
  let newWords = 0;
  for (const w of wordSet) {
    const out = path.join(WORDS_DIR, `${w}.mp3`);
    if (!fs.existsSync(out)) {
      await synthToFile(tts, `${w}.`, out, '-4%');
      newWords++;
      console.log('Generated word:', w);
    }
  }

  // 2. Unit 9 & 10 sentences + timings.json
  const timings = JSON.parse(fs.readFileSync(TIMINGS_PATH, 'utf8'));
  for (const s of sentences) {
    const out = path.join(SENTENCES_DIR, `${s.id}.mp3`);
    if (!fs.existsSync(out)) {
      await synthToFile(tts, s.text, out, '-8%');
      console.log('Generated sentence:', s.id);
    }
    const durSec = parseFloat(
      execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${out}"`)
        .toString()
        .trim()
    );
    const totalMs = Math.max(800, Math.round((durSec - 0.12) * 1000));
    const words = s.text.split(/\s+/);
    const weights = words.map((w) => Math.max(2, w.replace(/[^a-zA-Z]/g, '').length + 1));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let cursor = 40;
    const spans = weights.map((w, idx) => {
      const span = Math.round((w / totalW) * (totalMs - 80));
      const start = cursor;
      const end = idx === weights.length - 1 ? totalMs : start + span;
      cursor = end;
      return [start, end];
    });
    timings[s.id] = spans;
  }
  fs.writeFileSync(TIMINGS_PATH, JSON.stringify(timings, null, 2) + '\n', 'utf8');

  // 3. Quiz questions audio
  let newQuiz = 0;
  for (const q of quizzes) {
    const out = path.join(QUIZ_DIR, `${q.id}.mp3`);
    if (!fs.existsSync(out)) {
      await synthToFile(tts, q.text, out, '-4%');
      newQuiz++;
      console.log('Generated quiz:', q.id);
    }
  }

  console.log(`Done! New words: ${newWords}, Sentences: ${sentences.length}, New quizzes: ${newQuiz}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
