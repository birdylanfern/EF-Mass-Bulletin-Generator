import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateBulletinForSunday } from './liturgicalCalendar';
import {
  DRAFT_STORAGE_KEY,
  clearBulletinDraft,
  loadBulletinDraft,
  resolveInitialDraft,
  saveBulletinDraft,
} from './draftStorage';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('draftStorage', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: createMemoryStorage() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saves and loads bulletin draft together with its Sunday date', () => {
    const bulletin = generateBulletinForSunday(new Date(Date.UTC(2026, 10, 29)));
    bulletin.sunday.title = 'Edited Sunday Title';

    expect(saveBulletinDraft(bulletin)).toBe(true);
    const loaded = loadBulletinDraft();
    expect(loaded).not.toBeNull();
    expect(loaded?.sundayDate).toBe('2026-11-29');
    expect(loaded?.bulletin.sunday.title).toBe('Edited Sunday Title');
  });

  it('restores saved draft on load only when its Sunday matches upcomingSunday', () => {
    const upcomingBulletin = generateBulletinForSunday(new Date(Date.UTC(2026, 10, 29)));
    upcomingBulletin.generalInfo.priests = 'Fr. Custom';
    saveBulletinDraft(upcomingBulletin);

    const matched = resolveInitialDraft('2026-11-29');
    expect(matched.matchedDraft?.generalInfo.priests).toBe('Fr. Custom');
    expect(matched.differentDateDraft).toBeNull();
  });

  it('does not auto-restore a saved draft from a different Sunday, exposing it for the prompt instead', () => {
    const olderBulletin = generateBulletinForSunday(new Date(Date.UTC(2026, 10, 22)));
    olderBulletin.sunday.title = 'Old Draft';
    saveBulletinDraft(olderBulletin);

    const resolved = resolveInitialDraft('2026-11-29');
    expect(resolved.matchedDraft).toBeNull();
    expect(resolved.differentDateDraft).not.toBeNull();
    expect(resolved.differentDateDraft?.sundayDate).toBe('2026-11-22');
    expect(resolved.differentDateDraft?.bulletin.sunday.title).toBe('Old Draft');
  });

  it('handles storage errors and malformed JSON gracefully via try/catch', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('Quota / security error');
      },
      setItem: () => {
        throw new Error('Quota / security error');
      },
      removeItem: () => {
        throw new Error('Quota / security error');
      },
    };
    vi.stubGlobal('window', { localStorage: throwingStorage });

    const bulletin = generateBulletinForSunday(new Date(Date.UTC(2026, 10, 29)));
    expect(saveBulletinDraft(bulletin)).toBe(false);
    expect(loadBulletinDraft()).toBeNull();
    expect(() => clearBulletinDraft()).not.toThrow();

    // Malformed JSON
    const badJsonStorage = createMemoryStorage();
    badJsonStorage.setItem(DRAFT_STORAGE_KEY, '{not-valid-json');
    vi.stubGlobal('window', { localStorage: badJsonStorage });
    expect(loadBulletinDraft()).toBeNull();
  });
});
