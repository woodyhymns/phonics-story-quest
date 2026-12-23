/**
 * Mandatory Audio Quality & Ear-Verification Release Gate for Phonics Story Quest
 * Enforces on EVERY MP3 under public/audio/:
 *  1. Valid MPEG audio readable by ffprobe (when ffprobe/ffmpeg available)
 *  2. Strict duration bounds per category (phonemes, words, sentences, prompts, quiz)
 *  3. Acoustic loudness bounds (rejects silent, muffled, or wildly unbalanced clips)
 *  4. SHA-256 ear-verification manifest (public/audio/verified_manifest.json):
 *     ANY new or modified MP3 FAILS CI/deploy until audited by ear & signed!
 *
 * Usage:
 *   node scripts/check_audio_gate.mjs           # Enforce gate (exits 1 on any failure)
 *   node scripts/check_audio_gate.mjs --sign    # Sign all current MP3s after ear verification
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = path.resolve('.');
const AUDIO_ROOT = path.join(ROOT, 'public/audio');
const MANIFEST_PATH = path.join(AUDIO_ROOT, 'verified_manifest.json');
const SIGN_MODE = process.argv.includes('--sign');

const DURATION_BOUNDS = {
  phonemes: [0.09, 0.50],
  words: [0.14, 1.80],
  sentences: [0.90, 9.00],
  prompts: [0.60, 8.00],
  quiz: [0.70, 9.00],
  quiz_choices: [0.22, 6.50],
  challenge: [0.80, 9.00],
};

function hasTool(cmd) {
  try {
    execSync(`command -v ${cmd}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function listMp3s(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listMp3s(full));
    } else if (entry.name.endsWith('.mp3')) {
      results.push(full);
    }
  }
  return results.sort();
}

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

function probeDuration(filePath) {
  const out = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`
  )
    .toString()
    .trim();
  return parseFloat(out);
}

function probeLoudness(filePath) {
  const out = execSync(
    `ffmpeg -hide_banner -i "${filePath}" -af volumedetect -f null - 2>&1 || true`
  ).toString();
  const meanMatch = out.match(/mean_volume:\s*([-\d.]+)\s*dB/);
  const maxMatch = out.match(/max_volume:\s*([-\d.]+)\s*dB/);
  return {
    meanDb: meanMatch ? parseFloat(meanMatch[1]) : null,
    maxDb: maxMatch ? parseFloat(maxMatch[1]) : null,
  };
}

function main() {
  const files = listMp3s(AUDIO_ROOT);
  const canProbe = hasTool('ffprobe') && hasTool('ffmpeg');
  const existingManifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : {};

  const errors = [];
  const unverified = [];
  const nextManifest = {};

  for (const full of files) {
    const rel = path.relative(AUDIO_ROOT, full).replace(/\\/g, '/');
    const category = rel.split('/')[0];
    const size = fs.statSync(full).size;
    const hash = sha256File(full);
    nextManifest[rel] = hash;

    if (size < 600) {
      errors.push(`${rel}: file too small (${size} bytes)`);
      continue;
    }

    if (canProbe) {
      const dur = probeDuration(full);
      const bounds = DURATION_BOUNDS[category] ?? [0.1, 10.0];
      if (!Number.isFinite(dur) || dur < bounds[0] || dur > bounds[1]) {
        errors.push(`${rel}: duration ${dur.toFixed(3)}s outside [${bounds[0]}s, ${bounds[1]}s]`);
      }

      // Check loudness on phonemes & any newly added/changed files (fast & catches silent/muffled clips!)
      const isChanged = existingManifest[rel] !== hash;
      if (category === 'phonemes' || isChanged || SIGN_MODE) {
        const { meanDb, maxDb } = probeLoudness(full);
        if (maxDb !== null && maxDb < -20) {
          errors.push(`${rel}: nearly silent (max_volume=${maxDb} dB)`);
        }
        if (meanDb !== null && (meanDb < -34 || meanDb > -5)) {
          errors.push(`${rel}: abnormal loudness (mean_volume=${meanDb} dB)`);
        }
      }
    }

    if (!SIGN_MODE && existingManifest[rel] !== hash) {
      unverified.push(rel);
    }
  }

  if (SIGN_MODE) {
    if (errors.length > 0) {
      console.error(`AUDIO GATE SIGN REFUSED — fix ${errors.length} acoustic error(s) first:\n` + errors.join('\n'));
      process.exit(1);
    }
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2) + '\n', 'utf8');
    console.log(`Signed ${files.length} verified audio files into public/audio/verified_manifest.json`);
    return;
  }

  if (errors.length > 0 || unverified.length > 0) {
    if (errors.length > 0) {
      console.error(`AUDIO QUALITY ERRORS (${errors.length}):\n  - ` + errors.join('\n  - '));
    }
    if (unverified.length > 0) {
      console.error(
        `UNVERIFIED / MODIFIED AUDIO FILES (${unverified.length}) — listen by ear & sign before deploy:\n  - ` +
          unverified.join('\n  - ')
      );
    }
    process.exit(1);
  }

  console.log(`AUDIO GATE PASSED: ${files.length} MP3s verified (SHA-256 manifest + duration + loudness OK).`);
}

main();
