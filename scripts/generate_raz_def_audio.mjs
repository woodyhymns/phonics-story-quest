import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const OUT_DIR = path.join(BASE_DIR, 'public', 'audio', 'words');

const VOICE = 'en-US-AvaNeural';

const RAZ_DEF_WORDS = [
  // Level D
  'about', 'after', 'again', 'could', 'every', 'find', 'from', 'give',
  'just', 'know', 'live', 'many', 'new', 'old', 'over', 'some',
  // Level E
  'around', 'away', 'because', 'before', 'best', 'both', 'does', 'fast',
  'first', 'found', 'green', 'long', 'much', 'never', 'right', 'think',
  // Level F
  'always', 'bring', 'clean', 'draw', 'drink', 'eight', 'fall', 'full',
  'grow', 'hold', 'keep', 'kind', 'laugh', 'light', 'myself', 'today',
];

async function synthWord(tts, word) {
  const outPath = path.join(OUT_DIR, `${word}.mp3`);
  if (fs.existsSync(outPath)) return false;

  const rawPath = path.join(OUT_DIR, `${word}.raw.mp3`);
  const { audioStream } = tts.toStream(`${word}.`, { rate: '-4%' });
  await new Promise((res, rej) => {
    const ws = fs.createWriteStream(rawPath);
    audioStream.pipe(ws);
    ws.on('finish', res);
    ws.on('error', rej);
    audioStream.on('error', rej);
  });

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', rawPath,
    '-af', 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-55dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '2',
    outPath,
  ]);
  fs.unlinkSync(rawPath);
  return true;
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  let count = 0;
  for (const w of RAZ_DEF_WORDS) {
    const created = await synthWord(tts, w);
    if (created) {
      process.stdout.write(`${w} `);
      count++;
    }
  }
  console.log(`\nGenerated ${count} new RAZ Level D/E/F word MP3s!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
