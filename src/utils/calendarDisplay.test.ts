import { describe, expect, it } from 'vitest';
import { CalendarDay } from '../types/bulletin';
import { ROMAN_SANCTORAL_1962 } from '../data/romanSanctoral1962';
import { SINGAPORE_SPECIFIC_FEASTS } from '../data/singaporeFeasts';
import {
  buildUpdatedDateFormatted,
  formatCalendarWeekRange,
  formatFeastTitle,
  formatWeekdayShort,
  getRowMonthVisibility,
  normalizeEditedWeekday,
  parseCalendarDateParts,
} from './calendarDisplay';

const makeDay = (dateStr: string, dayOfWeek: string, dateFormatted: string): CalendarDay => ({
  id: dateStr,
  dateStr,
  dayOfWeek,
  dateFormatted,
  title: 'Feria',
  liturgicalClass: 'IV',
  isSunday: dayOfWeek === 'Sunday',
});

describe('formatCalendarWeekRange', () => {
  it('formats same-month week ranges as "19-25 October 2026"', () => {
    const mon = makeDay('2026-10-19', 'Monday', 'October 19, 2026');
    const sun = makeDay('2026-10-25', 'Sunday', 'October 25, 2026');
    expect(formatCalendarWeekRange(mon, sun)).toBe('19-25 October 2026');
  });

  it('formats cross-month same-year week ranges cleanly', () => {
    const mon = makeDay('2026-10-26', 'Monday', 'October 26, 2026');
    const sun = makeDay('2026-11-01', 'Sunday', 'November 1, 2026');
    expect(formatCalendarWeekRange(mon, sun)).toBe('26 Oct - 1 Nov 2026');
  });

  it('formats cross-year week ranges as "28 Dec 2026 - 3 Jan 2027"', () => {
    const mon = makeDay('2026-12-28', 'Monday', 'December 28, 2026');
    const sun = makeDay('2027-01-03', 'Sunday', 'January 3, 2027');
    expect(formatCalendarWeekRange(mon, sun)).toBe('28 Dec 2026 - 3 Jan 2027');
  });
});

describe('getRowMonthVisibility', () => {
  it('shows month only on the first row when the entire week is in one month', () => {
    const rows = [
      makeDay('2026-10-19', 'Monday', 'October 19, 2026'),
      makeDay('2026-10-20', 'Tuesday', 'October 20, 2026'),
      makeDay('2026-10-21', 'Wednesday', 'October 21, 2026'),
      makeDay('2026-10-22', 'Thursday', 'October 22, 2026'),
      makeDay('2026-10-23', 'Friday', 'October 23, 2026'),
      makeDay('2026-10-24', 'Saturday', 'October 24, 2026'),
      makeDay('2026-10-25', 'Sunday', 'October 25, 2026'),
    ];
    expect(getRowMonthVisibility(rows)).toEqual([true, false, false, false, false, false, false]);
  });

  it('shows month on the first row and again when crossing into a new month', () => {
    const rows = [
      makeDay('2026-12-28', 'Monday', 'December 28, 2026'),
      makeDay('2026-12-29', 'Tuesday', 'December 29, 2026'),
      makeDay('2026-12-30', 'Wednesday', 'December 30, 2026'),
      makeDay('2026-12-31', 'Thursday', 'December 31, 2026'),
      makeDay('2027-01-01', 'Friday', 'January 1, 2027'),
      makeDay('2027-01-02', 'Saturday', 'January 2, 2027'),
      makeDay('2027-01-03', 'Sunday', 'January 3, 2027'),
    ];
    expect(getRowMonthVisibility(rows)).toEqual([true, false, false, false, true, false, false]);
  });
});

describe('weekday & date edit helpers', () => {
  it('formats standard weekdays as 3-letter uppercase and round-trips edits', () => {
    expect(formatWeekdayShort('Monday')).toBe('MON');
    expect(formatWeekdayShort('Sunday')).toBe('SUN');
    expect(normalizeEditedWeekday('tue')).toBe('Tuesday');
    expect(formatWeekdayShort('Vigil')).toBe('VIGIL');
  });

  it('parses date parts and updates dateFormatted when day or month is edited', () => {
    const day = makeDay('2026-10-19', 'Monday', 'October 19, 2026');
    expect(parseCalendarDateParts(day)).toEqual({
      year: 2026,
      monthIndex: 9,
      monthFull: 'October',
      monthShort: 'Oct',
      day: 19,
    });
    expect(buildUpdatedDateFormatted(day, { dayInput: '21' })).toBe('October 21, 2026');
    expect(buildUpdatedDateFormatted(day, { monthInput: 'nov' })).toBe('November 19, 2026');
  });
});

describe('formatFeastTitle', () => {
  it('standardizes Saint/Saints to St./Sts. and applies title case with lowercase connectors', () => {
    expect(formatFeastTitle('Saint Peter of Alcantara, confessor')).toBe(
      'St. Peter of Alcantara, Confessor'
    );
    expect(formatFeastTitle('Saints Ursula and her companions, virgins and martyrs')).toBe(
      'Sts. Ursula and her Companions, Virgins and Martyrs'
    );
    expect(formatFeastTitle('Saint Paul, the first hermit, confessor')).toBe(
      'St. Paul, the First Hermit, Confessor'
    );
    expect(formatFeastTitle('Saint Pius X, pope and confessor')).toBe(
      'St. Pius X, Pope and Confessor'
    );
    expect(formatFeastTitle('Dedication of the Basilicas of Saints Peter and Paul')).toBe(
      'Dedication of the Basilicas of Sts. Peter and Paul'
    );
    expect(formatFeastTitle('21st Sunday after Pentecost')).toBe('21st Sunday after Pentecost');
    expect(formatFeastTitle('4th Sunday after Epiphany (Resumed)')).toBe(
      '4th Sunday after Epiphany (Resumed)'
    );
    expect(formatFeastTitle('All Saints')).toBe('All Saints');
    expect(formatFeastTitle('Propaganda Fide, Saint Luke, evangelist')).toBe(
      'Propaganda Fide, St. Luke, Evangelist'
    );
  });

  it('standardizes every entry in ROMAN_SANCTORAL_1962 and SINGAPORE_SPECIFIC_FEASTS cleanly', () => {
    for (const feast of [...ROMAN_SANCTORAL_1962, ...SINGAPORE_SPECIFIC_FEASTS]) {
      const formatted = formatFeastTitle(feast.name);
      expect(formatted).not.toMatch(/(?<![A-Za-z])Saint(?![A-Za-z])/);
      expect(formatted).not.toMatch(/\b(confessor|bishop|martyr|martyrs|virgin|virgins|doctor|pope|widow|abbot|apostle|apostles|evangelist)\b/);
    }
  });
});
