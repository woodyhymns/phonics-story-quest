import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const OUT_DIR = path.join(BASE_DIR, 'public', 'audio', 'words');

const VOICE = 'en-US-AvaNeural';

const RAZ_WORDS = [
  // Level A
  'a', 'the', 'i', 'see', 'is', 'in', 'on', 'to', 'we', 'go', 'can', 'my', 'it', 'at', 'up', 'and',
  // Level B
  'he', 'she', 'you', 'look', 'like', 'play', 'big', 'red', 'for', 'has', 'with', 'by', 'no', 'come', 'here', 'this',
  // Level C
  'they', 'said', 'are', 'was', 'have', 'little', 'out', 'all', 'what', 'where', 'down', 'into', 'want', 'make', 'good', 'eat',
];

async function synthWord(tts, word) {
  const outPath = path.join(OUT_DIR, `${word}.mp3`);
  if (fs.existsSync(outPath)) return false;

  const rawPath = path.join(OUT_DIR, `${word}.raw.mp3`);
  const spoken = word === 'i' ? 'I.' : `${word}.`;
  const { audioStream } = tts.toStream(spoken, { rate: '-4%' });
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
  for (const w of RAZ_WORDS) {
    const created = await synthWord(tts, w);
    if (created) {
      process.stdout.write(`${w} `);
      count++;
    }
  }
  console.log(`\nGenerated ${count} new RAZ word MP3s!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
