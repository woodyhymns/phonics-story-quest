import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const AUDIO_DIR = path.join(BASE_DIR, 'public', 'audio');

const VOICE = 'en-US-AvaNeural';

const NEW_WORDS = [
  'rat', 'ran', 'oh', 'no', 'red', 'bug', 'hop', 'dug', 'mud',
  'frog', 'swim', 'spot', 'stop', 'plum', 'clap', 'plop', 'has', 'for', 'at',
];

const NEW_SENTENCES = {
  u1_p4: 'Oh no! A rat ran on the mat!',
  u1_p5: 'The fat cat ran and ran!',
  u1_p6: 'The hat sat on the rat!',
  u2_p4: 'Dig, dig! The pit is big!',
  u2_p5: 'A red bug is in the pit!',
  u2_p6: 'The pig and the bug sit in the pit.',
  u3_p4: 'A red bug is on the log!',
  u3_p5: 'Hop, dog, hop! The dog can hop!',
  u3_p6: 'The dog dug in the mud!',
  u4_p1: 'A big frog sat on a log.',
  u4_p2: 'The frog has a red spot.',
  u4_p3: 'Plop! The frog can swim!',
  u4_p4: 'Stop, frog, stop! A big plum!',
  u4_p5: 'The frog has a big plum!',
  u4_p6: 'Swim, frog, swim! Clap for the frog!',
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

async function synthPhonemeE(tts) {
  const outPath = path.join(AUDIO_DIR, 'phonemes', 'e.mp3');
  const raw = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream('egg', { rate: '-35%' });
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
    '-af', 'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,atrim=0:0.15,afade=t=out:st=0.11:d=0.04,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '3',
    outPath,
  ]);
  fs.unlinkSync(raw);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  console.log('1/3 Phoneme e...');
  await synthPhonemeE(tts);

  console.log('2/3 New words...');
  for (const w of NEW_WORDS) {
    process.stdout.write(`${w} `);
    await synthClean(tts, `${w}.`, path.join(AUDIO_DIR, 'words', `${w}.mp3`), '-4%');
  }
  console.log('\n3/3 New sentences...');
  for (const [id, sent] of Object.entries(NEW_SENTENCES)) {
    process.stdout.write(`${id} `);
    await synthClean(tts, sent, path.join(AUDIO_DIR, 'sentences', `${id}.mp3`), '-6%');
  }
  console.log('\nDone generating all new expansion audio!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
