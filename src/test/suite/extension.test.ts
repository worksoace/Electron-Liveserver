import { describe, expect, it, vi } from 'vitest';
import { debounce } from '../../utils/debounce';
import { isMainProcessFile } from '../../utils/electronEntry';
import { tryParseElectronStartScript } from '../../utils/parseElectronScript';

describe('debounce', () => {
  it('delays function execution', async () => {
    vi.useFakeTimers();
    let count = 0;
    const fn = debounce(() => {
      count += 1;
    }, 300);

    fn();
    fn();
    fn();

    expect(count).toBe(0);
    await vi.advanceTimersByTimeAsync(300);
    expect(count).toBe(1);
    vi.useRealTimers();
  });
});

describe('isMainProcessFile', () => {
  it('detects main process entry files', () => {
    expect(isMainProcessFile('src/main.ts')).toBe(true);
    expect(isMainProcessFile('electron/main.js')).toBe(true);
    expect(isMainProcessFile('main.js')).toBe(true);
    expect(isMainProcessFile('electron/renderer.js')).toBe(false);
    expect(isMainProcessFile('src/renderer/app.tsx')).toBe(false);
  });
});

describe('tryParseElectronStartScript', () => {
  it('parses simple electron start scripts', () => {
    expect(tryParseElectronStartScript('electron .')).toEqual({
      electronArgs: ['.'],
    });
    expect(tryParseElectronStartScript('npx electron .')).toEqual({
      electronArgs: ['.'],
    });
  });

  it('returns undefined for complex scripts', () => {
    expect(tryParseElectronStartScript('webpack && electron .')).toBeUndefined();
    expect(tryParseElectronStartScript('node build.js')).toBeUndefined();
  });
});
