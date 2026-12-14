import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock HTMLAudioElement for jsdom
class MockAudio {
  src = '';
  currentTime = 0;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src?: string) {
    if (src) this.src = src;
  }
  play() {
    setTimeout(() => this.onended?.(), 0);
    return Promise.resolve();
  }
  pause() {}
}

Object.defineProperty(window, 'Audio', {
  writable: true,
  value: MockAudio,
});

// Mock canvas-confetti
vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}));
