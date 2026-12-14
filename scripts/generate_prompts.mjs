import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const OUT_DIR = path.join(BASE_DIR, 'public', 'audio', 'prompts');

const VOICE = 'en-US-AvaNeural';

const PROMPTS = {
  pop_intro: 'Listen to the sound, and pop the bubble!',
  blend_intro: 'Tap each letter, then slide to blend!',
  pick_picture: 'Now pick the matching picture!',
  build_intro: 'Listen to the word, and build it in the boxes!',
  heart_intro: 'Meet the heart words! Tap each card to listen.',
  book_intro: 'Time to read your book! Tap any word for help.',
  great_job: 'Great job!',
  you_did_it: 'Awesome! You read the whole book!',
  try_again: 'Oops, try again!',
};

async function synth(tts, text, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpPath = outPath + '.raw.mp3';
  const { audioStream } = tts.toStream(text, { rate: '-4%' });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(tmpPath);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });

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
  for (const [key, text] of Object.entries(PROMPTS)) {
    process.stdout.write(`${key} `);
    await synth(tts, text, path.join(OUT_DIR, `${key}.mp3`));
  }
  console.log('\nDone generating English voice prompts!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
