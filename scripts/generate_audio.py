#!/usr/bin/env python3
"""Generate crisp American English MP3 audio files for Phonics Adventure using macOS Samantha + ffmpeg."""
import os
import subprocess
import tempfile

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_DIR = os.path.join(BASE_DIR, "public", "audio")
VOICE = "Samantha"

# macOS Speech Synthesis Phoneme codes (Apple Speech Synthesis Manager):
# Using short, clean American English letter sounds (no letter names!).
PHONEMES = {
    "a": "[[inpt PHON]]1AE[[inpt TEXT]]",       # /æ/ as in cat
    "i": "[[inpt PHON]]1IH[[inpt TEXT]]",       # /ɪ/ as in pig
    "o": "[[inpt PHON]]1AA[[inpt TEXT]]",       # /ɑ/ as in dog/hot
    "u": "[[inpt PHON]]1UX[[inpt TEXT]]",       # /ʌ/ as in sun (or 1AX)
    "b": "[[inpt PHON]]b1AX[[inpt TEXT]]",      # /b/
    "c": "[[inpt PHON]]k1AX[[inpt TEXT]]",      # /k/
    "d": "[[inpt PHON]]d1AX[[inpt TEXT]]",      # /d/
    "f": "[[inpt PHON]]ffff[[inpt TEXT]]",      # /f/
    "g": "[[inpt PHON]]g1AX[[inpt TEXT]]",      # /g/
    "h": "[[inpt PHON]]h1AX[[inpt TEXT]]",      # /h/
    "l": "[[inpt PHON]]llll[[inpt TEXT]]",      # /l/
    "m": "[[inpt PHON]]mmmm[[inpt TEXT]]",      # /m/
    "n": "[[inpt PHON]]nnnn[[inpt TEXT]]",      # /n/
    "p": "[[inpt PHON]]p1AX[[inpt TEXT]]",      # /p/
    "r": "[[inpt PHON]]rrrr[[inpt TEXT]]",      # /r/
    "s": "[[inpt PHON]]ssss[[inpt TEXT]]",      # /s/
    "t": "[[inpt PHON]]t1AX[[inpt TEXT]]",      # /t/
    "w": "[[inpt PHON]]w1AX[[inpt TEXT]]",      # /w/
}

WORDS = [
    # Unit 1 CVC + Sight
    "cat", "mat", "sat", "fat", "hat", "nap",
    "a", "the", "on", "in",
    # Unit 2 CVC + Sight
    "pig", "big", "dig", "sit", "win", "pit",
    "is", "can",
    # Unit 3 CVC + Sight
    "dog", "log", "hot", "sun", "run", "fun",
    "and",
]

SENTENCES = {
    "u1_p1": "A fat cat in a hat.",
    "u1_p2": "The cat sat on a mat.",
    "u1_p3": "Nap, fat cat, nap!",
    "u2_p1": "The pig is big.",
    "u2_p2": "The big pig can dig a pit.",
    "u2_p3": "Sit in the pit! The big pig can win!",
    "u3_p1": "The sun is hot.",
    "u3_p2": "The dog is on a log.",
    "u3_p3": "Run, dog, run! The sun is fun!",
}


def synth_to_mp3(text: str, out_mp3: str, rate: int = 165):
    os.makedirs(os.path.dirname(out_mp3), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".aiff", delete=False) as tmp:
        aiff_path = tmp.name
    try:
        subprocess.run(
            ["say", "-v", VOICE, "-r", str(rate), "-o", aiff_path, text],
            check=True,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", aiff_path,
                "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5:LRA=11",
                "-codec:a", "libmp3lame", "-qscale:a", "4",
                out_mp3,
            ],
            check=True,
        )
    finally:
        if os.path.exists(aiff_path):
            os.remove(aiff_path)


def main():
    print("Generating phonemes...")
    for key, phon in PHONEMES.items():
        synth_to_mp3(phon, os.path.join(AUDIO_DIR, "phonemes", f"{key}.mp3"), rate=150)

    print("Generating words...")
    for word in WORDS:
        # For "a", use natural unstressed/short article sound or clear "a"
        spoken = "uh" if word == "a" else word
        synth_to_mp3(spoken, os.path.join(AUDIO_DIR, "words", f"{word}.mp3"), rate=155)

    print("Generating sentences...")
    for sid, sentence in SENTENCES.items():
        synth_to_mp3(sentence, os.path.join(AUDIO_DIR, "sentences", f"{sid}.mp3"), rate=148)

    print("Done! All audio files generated.")


if __name__ == "__main__":
    main()
