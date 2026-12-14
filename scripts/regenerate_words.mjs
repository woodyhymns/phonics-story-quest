import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.dirname(__dirname);
const OUT_DIR = path.join(BASE_DIR, 'public', 'audio', 'words');

// Strictly monolingual US English AvaNeural — warm, crystal clear, zero language misdetection!
const VOICE = 'en-US-AvaNeural';

const WORDS = [
  'cat', 'mat', 'sat', 'fat', 'hat', 'nap',
  'a', 'the', 'on', 'in',
  'pig', 'big', 'dig', 'sit', 'win', 'pit',
  'is', 'can',
  'dog', 'log', 'hot', 'sun', 'run', 'fun',
  'and',
];

async function synthWord(tts, word) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const rawPath = path.join(OUT_DIR, `${word}.raw.mp3`);
  const outPath = path.join(OUT_DIR, `${word}.mp3`);

  // Adding a period gives clean, complete, natural standalone word prosody.
  // For "a", speaking "A." in US English gives a crisp natural standalone pronunciation.
  const text = `${word}.`;
  const { audioStream } = tts.toStream(text, { rate: '-4%' });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(rawPath);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });

  // Gentle trim ONLY of dead leading silence (-55dB), keep full natural ending decay!
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', rawPath,
    '-af', 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-55dB,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-codec:a', 'libmp3lame', '-qscale:a', '2',
    outPath,
  ]);
  fs.unlinkSync(rawPath);
}

async function main() {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  for (const word of WORDS) {
    process.stdout.write(`${word} `);
    await synthWord(tts, word);
  }
  console.log('\nDone regenerating all 25 crisp standalone words!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
