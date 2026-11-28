import { CalendarDay } from '../types/bulletin';

const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export interface ParsedCalendarDate {
  year: number;
  monthIndex: number; // 0-11
  monthFull: string;
  monthShort: string; // e.g. 'Oct'
  day: number;
  customDayLabel?: string;
}

function resolveMonthIndex(token: string): number {
  const lower = token.trim().toLowerCase();
  for (let i = 0; i < MONTHS_FULL.length; i++) {
    if (
      MONTHS_FULL[i].toLowerCase() === lower ||
      MONTHS_SHORT[i].toLowerCase() === lower ||
      (lower === 'sept' && i === 8)
    ) {
      return i;
    }
  }
  return -1;
}

function parseIsoDateParts(dateStr: string): { year: number; monthIndex: number; day: number } {
  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const monthIndex = Math.max(0, Math.min(11, parseInt(isoMatch[2], 10) - 1));
    const day = parseInt(isoMatch[3], 10);
    return { year, monthIndex, day };
  }
  return { year: 2026, monthIndex: 0, day: 1 };
}

/**
 * Extracts year, month, and day from a CalendarDay without altering liturgical calculations.
 * Prefers `dateFormatted` (so user edits take effect) and falls back to `dateStr`.
 */
export function parseCalendarDateParts(day: Pick<CalendarDay, 'dateStr' | 'dateFormatted'>): ParsedCalendarDate {
  const iso = parseIsoDateParts(day.dateStr);
  const formatted = (day.dateFormatted || '').trim();

  // Standard format: "October 19, 2026" or "October 19 2026" or "October 19"
  const monthFirst = formatted.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4})|\s+(\d{4}))?$/);
  if (monthFirst) {
    const mIdx = resolveMonthIndex(monthFirst[1]);
    if (mIdx >= 0) {
      const parsedDay = parseInt(monthFirst[2], 10);
      const parsedYear = monthFirst[3]
        ? parseInt(monthFirst[3], 10)
        : monthFirst[4]
          ? parseInt(monthFirst[4], 10)
          : iso.year;
      return {
        year: parsedYear,
        monthIndex: mIdx,
        monthFull: MONTHS_FULL[mIdx],
        monthShort: MONTHS_SHORT[mIdx],
        day: parsedDay,
      };
    }
  }

  // Day-first format: "19 OCT", "19 October 2026"
  const dayFirst = formatted.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?$/);
  if (dayFirst) {
    const mIdx = resolveMonthIndex(dayFirst[2]);
    if (mIdx >= 0) {
      const parsedDay = parseInt(dayFirst[1], 10);
      const parsedYear = dayFirst[3] ? parseInt(dayFirst[3], 10) : iso.year;
      return {
        year: parsedYear,
        monthIndex: mIdx,
        monthFull: MONTHS_FULL[mIdx],
        monthShort: MONTHS_SHORT[mIdx],
        day: parsedDay,
      };
    }
  }

  // Pure numeric edit or fallback
  if (/^\d{1,2}$/.test(formatted)) {
    return {
      year: iso.year,
      monthIndex: iso.monthIndex,
      monthFull: MONTHS_FULL[iso.monthIndex],
      monthShort: MONTHS_SHORT[iso.monthIndex],
      day: parseInt(formatted, 10),
    };
  }

  return {
    year: iso.year,
    monthIndex: iso.monthIndex,
    monthFull: MONTHS_FULL[iso.monthIndex],
    monthShort: MONTHS_SHORT[iso.monthIndex],
    day: iso.day,
    customDayLabel: formatted && formatted !== `${MONTHS_FULL[iso.monthIndex]} ${iso.day}, ${iso.year}`
      ? formatted
      : undefined,
  };
}

/**
 * Formats dayOfWeek into uppercase 3-letter label (e.g. "Monday" -> "MON"),
 * preserving any non-standard custom text edited by the user.
 */
export function formatWeekdayShort(dayOfWeek: string, dateStr?: string): string {
  const trimmed = (dayOfWeek || '').trim();
  const idx = WEEKDAYS_FULL.findIndex((w) => w.toLowerCase() === trimmed.toLowerCase());
  if (idx >= 0) {
    return WEEKDAYS_SHORT[idx];
  }
  const shortIdx = WEEKDAYS_SHORT.findIndex((w) => w === trimmed.toUpperCase());
  if (shortIdx >= 0) {
    return WEEKDAYS_SHORT[shortIdx];
  }
  if (trimmed) {
    return trimmed.toUpperCase();
  }
  if (dateStr) {
    const { year, monthIndex, day } = parseIsoDateParts(dateStr);
    const d = new Date(Date.UTC(year, monthIndex, day));
    return WEEKDAYS_SHORT[d.getUTCDay()];
  }
  return '';
}

/**
 * Normalizes an edited weekday label back into CalendarDay.dayOfWeek when it matches a standard weekday.
 */
export function normalizeEditedWeekday(edited: string): string {
  const trimmed = edited.trim();
  if (!trimmed) return '';
  const upper = trimmed.toUpperCase();
  const shortIdx = WEEKDAYS_SHORT.indexOf(upper as (typeof WEEKDAYS_SHORT)[number]);
  if (shortIdx >= 0) {
    return WEEKDAYS_FULL[shortIdx];
  }
  const fullIdx = WEEKDAYS_FULL.findIndex((w) => w.toLowerCase() === trimmed.toLowerCase());
  if (fullIdx >= 0) {
    return WEEKDAYS_FULL[fullIdx];
  }
  return trimmed;
}

/**
 * Builds an updated dateFormatted string ("Month Day, Year") after editing a row's day number or month.
 */
export function buildUpdatedDateFormatted(
  day: Pick<CalendarDay, 'dateStr' | 'dateFormatted'>,
  patch: { dayInput?: string; monthInput?: string }
): string {
  const current = parseCalendarDateParts(day);
  let nextDay = current.day;
  let nextMonthIndex = current.monthIndex;

  if (patch.dayInput !== undefined) {
    const trimmed = patch.dayInput.trim();
    if (!trimmed) return day.dateFormatted;
    if (/^\d{1,2}$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n >= 1 && n <= 31) {
        nextDay = n;
      } else {
        return trimmed;
      }
    } else {
      return trimmed;
    }
  }

  if (patch.monthInput !== undefined) {
    const trimmed = patch.monthInput.trim();
    if (!trimmed) return day.dateFormatted;
    const mIdx = resolveMonthIndex(trimmed);
    if (mIdx >= 0) {
      nextMonthIndex = mIdx;
    } else {
      return day.dateFormatted;
    }
  }

  return `${MONTHS_FULL[nextMonthIndex]} ${nextDay}, ${current.year}`;
}

/**
 * Formats the Calendar of the Week heading date range:
 * - Same month & year: "19-25 October 2026"
 * - Crossing months (same year): "28 Sep - 4 Oct 2026"
 * - Crossing years: "28 Dec 2026 - 3 Jan 2027"
 */
export function formatCalendarWeekRange(
  firstDay: Pick<CalendarDay, 'dateStr' | 'dateFormatted'>,
  lastDay: Pick<CalendarDay, 'dateStr' | 'dateFormatted'>
): string {
  const start = parseCalendarDateParts(firstDay);
  const end = parseCalendarDateParts(lastDay);

  if (start.year === end.year && start.monthIndex === end.monthIndex) {
    return `${start.day}-${end.day} ${start.monthFull} ${start.year}`;
  }

  if (start.year === end.year) {
    return `${start.day} ${start.monthShort} - ${end.day} ${end.monthShort} ${end.year}`;
  }

  return `${start.day} ${start.monthShort} ${start.year} - ${end.day} ${end.monthShort} ${end.year}`;
}

/**
 * Determines which rows in a sequence [Mon..Sat, Next Sun] should display their month label:
 * only the first row or when the month/year changes from the preceding row.
 */
export function getRowMonthVisibility(
  days: Array<Pick<CalendarDay, 'dateStr' | 'dateFormatted'>>
): boolean[] {
  const parts = days.map(parseCalendarDateParts);
  return parts.map((p, idx) => {
    if (idx === 0) return true;
    const prev = parts[idx - 1];
    return p.monthIndex !== prev.monthIndex || p.year !== prev.year;
  });
}

const TITLE_CASE_CONNECTORS = new Set([
  'a',
  'an',
  'and',
  'after',
  'as',
  'at',
  'but',
  'by',
  'de',
  'for',
  'from',
  'her',
  'his',
  'in',
  'into',
  'la',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
]);

const ROMAN_CLASS_OR_REGNAL_RE = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)$/i;
const ORDINAL_NUMBER_RE = /^(\d+)(st|nd|rd|th)$/i;

function formatWordSegment(segment: string, forceCapitalize: boolean): string {
  if (!segment) return segment;

  const ordMatch = segment.match(ORDINAL_NUMBER_RE);
  if (ordMatch) {
    return `${ordMatch[1]}${ordMatch[2].toLowerCase()}`;
  }

  if (ROMAN_CLASS_OR_REGNAL_RE.test(segment)) {
    return segment.toUpperCase();
  }

  const lower = segment.toLocaleLowerCase();
  if (!forceCapitalize && TITLE_CASE_CONNECTORS.has(lower)) {
    return lower;
  }

  return segment.charAt(0).toLocaleUpperCase() + segment.slice(1).toLocaleLowerCase();
}

/**
 * Presentation-only standardization for feast titles and commemorations:
 * - Standardizes "Saint" -> "St." and "Saints" -> "Sts." (preserving "All Saints").
 * - Applies consistent Title Case while keeping connectors (a, and, after, de, for, of, the, etc.) lowercase
 *   unless they open the title or a parenthetical phrase.
 */
export function formatFeastTitle(raw: string): string {
  if (!raw) return raw;
  // Preserve explicit markdown links or raw URLs untouched
  if (/https?:\/\/|mailto:|\]\(/i.test(raw)) {
    return raw;
  }

  const standardizedSaint = raw
    .replace(/(?<![A-Za-z])Saint(?![A-Za-z])/gi, 'St.')
    .replace(/(?<!All\s)(?<![A-Za-z])Saints(?![A-Za-z])/gi, 'Sts.');

  const tokens = standardizedSaint.split(/(\s+)/);
  let nextStartsPhrase = true;

  return tokens
    .map((token) => {
      if (!token) return token;
      if (/^\s+$/.test(token)) return token;

      const match = token.match(/^([^A-Za-z0-9À-ÖØ-öø-ÿ]*)(.*?)([^A-Za-z0-9À-ÖØ-öø-ÿ]*)$/);
      if (!match) return token;

      const [, leading, core, trailing] = match;
      if (!core) {
        if (token === '—' || token === '-' || token === ':') {
          nextStartsPhrase = true;
        }
        return token;
      }

      const startsWithOpenParen = leading.includes('(');
      const isPhraseStart = nextStartsPhrase || startsWithOpenParen;
      const lowerCore = core.toLocaleLowerCase();

      let formattedCore: string;
      if ((lowerCore === 'st' || lowerCore === 'sts') && trailing.startsWith('.')) {
        formattedCore = lowerCore === 'st' ? 'St' : 'Sts';
      } else {
        const parts = core.split('-');
        formattedCore = parts
          .map((part, partIdx) => formatWordSegment(part, isPhraseStart || partIdx > 0))
          .join('-');
      }

      nextStartsPhrase = trailing.includes(':') || trailing.includes('—');
      return `${leading}${formattedCore}${trailing}`;
    })
    .join('');
}

