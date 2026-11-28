import { BulletinData } from '../types/bulletin';

export const DRAFT_STORAGE_KEY = 'ef-bulletin-draft-v1';

export interface StoredBulletinDraft {
  sundayDate: string;
  bulletin: BulletinData;
}

function isValidBulletinData(value: unknown): value is BulletinData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data.generationDate === 'string' &&
    Boolean(data.sunday && typeof data.sunday === 'object') &&
    Array.isArray(data.weekDays) &&
    Boolean(data.nextSunday && typeof data.nextSunday === 'object') &&
    Boolean(data.massSettings && typeof data.massSettings === 'object') &&
    Array.isArray(data.announcements) &&
    Boolean(data.meditation && typeof data.meditation === 'object') &&
    Boolean(data.generalInfo && typeof data.generalInfo === 'object')
  );
}

function parseStoredDraft(parsed: unknown): StoredBulletinDraft | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;

  if (typeof record.sundayDate === 'string' && isValidBulletinData(record.bulletin)) {
    return {
      sundayDate: record.sundayDate,
      bulletin: record.bulletin,
    };
  }

  // Backward compatibility with legacy flat draft shape
  if (isValidBulletinData(parsed)) {
    return {
      sundayDate: parsed.generationDate,
      bulletin: parsed,
    };
  }

  return null;
}

export function loadBulletinDraft(): StoredBulletinDraft | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parseStoredDraft(parsed);
  } catch {
    return null;
  }
}

export function saveBulletinDraft(data: BulletinData): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const payload: StoredBulletinDraft = {
      sundayDate: data.generationDate,
      bulletin: data,
    };
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearBulletinDraft(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

export interface InitialDraftResolution {
  matchedDraft: BulletinData | null;
  differentDateDraft: StoredBulletinDraft | null;
}

export function resolveInitialDraft(upcomingSundayIso: string): InitialDraftResolution {
  const stored = loadBulletinDraft();
  if (!stored) {
    return { matchedDraft: null, differentDateDraft: null };
  }
  if (stored.sundayDate === upcomingSundayIso) {
    return { matchedDraft: stored.bulletin, differentDateDraft: null };
  }
  return { matchedDraft: null, differentDateDraft: stored };
}
