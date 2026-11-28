import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyThemeClass,
  loadTheme,
  saveTheme,
} from './themeStorage';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('themeStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to dark when localStorage has no saved theme', () => {
    vi.stubGlobal('window', { localStorage: createMemoryStorage() });
    expect(loadTheme()).toBe('dark');
  });

  it('returns light only when stored theme is light, otherwise dark', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    saveTheme('light');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(loadTheme()).toBe('light');

    storage.setItem(THEME_STORAGE_KEY, 'unexpected-value');
    expect(loadTheme()).toBe('dark');

    saveTheme('dark');
    expect(loadTheme()).toBe('dark');
  });

  it('handles storage exceptions gracefully via try/catch and falls back to dark', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    vi.stubGlobal('window', { localStorage: throwingStorage });

    expect(loadTheme()).toBe('dark');
    expect(() => saveTheme('light')).not.toThrow();
  });

  it('toggles the dark class on documentElement cleanly', () => {
    const toggle = vi.fn();
    vi.stubGlobal('document', {
      documentElement: {
        classList: { toggle },
      },
    });

    applyThemeClass('dark');
    expect(toggle).toHaveBeenCalledWith('dark', true);

    applyThemeClass('light');
    expect(toggle).toHaveBeenCalledWith('dark', false);
  });
});
