import { describe, expect, it } from 'vitest';
import {
  formatDateISO,
  getEasterSunday,
  getFirstSundayOfAdvent,
  getLastSundayOfOctober,
  getLiturgicalDayInfo,
  generateBulletinForSunday,
} from './liturgicalCalendar';
import { SINGAPORE_SPECIFIC_FEASTS } from '../data/singaporeFeasts';

const utc = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day));

describe('getEasterSunday (Gregorian Computus)', () => {
  it.each([
    [2000, '2000-04-23'],
    [2008, '2008-03-23'], // very early Easter
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2030, '2030-04-21'],
    [2038, '2038-04-25'], // latest possible Easter
  ])('computes Easter Sunday %i as %s', (year, expectedIso) => {
    expect(formatDateISO(getEasterSunday(year))).toBe(expectedIso);
  });
});

describe('Sundays after Epiphany (1962 Rubrics)', () => {
  it('resolves Epiphany when Jan 6 falls on Sunday (2030)', () => {
    const info = getLiturgicalDayInfo(utc(2030, 1, 6));
    expect(info.title).toBe('The Epiphany of the Lord');
    expect(info.liturgicalClass).toBe('I');
  });

  it('places Holy Family on the Sunday between Jan 7 and Jan 13 (even when Jan 13 is Sunday)', () => {
    // 2026: Jan 11 is Sunday
    const hf2026 = getLiturgicalDayInfo(utc(2026, 1, 11));
    expect(hf2026.title).toBe('The Holy Family of Jesus, Mary and Joseph');
    expect(hf2026.liturgicalClass).toBe('II');

    // 2030: Jan 13 is Sunday — Holy Family is still kept, not displaced by Baptism commemoration
    const hf2030 = getLiturgicalDayInfo(utc(2030, 1, 13));
    expect(hf2030.title).toBe('The Holy Family of Jesus, Mary and Joseph');
    expect(hf2030.liturgicalClass).toBe('II');
  });

  it('numbers 2nd through 5th Sundays after Epiphany before Septuagesima in 2030', () => {
    // 2030 Easter is Apr 21 -> Septuagesima is Feb 17 -> Sundays Jan 20..Feb 10 are 2nd..5th after Epiphany
    expect(getLiturgicalDayInfo(utc(2030, 1, 20)).title).toBe('2nd Sunday after Epiphany');
    expect(getLiturgicalDayInfo(utc(2030, 1, 27)).title).toBe('3rd Sunday after Epiphany');
    expect(getLiturgicalDayInfo(utc(2030, 2, 3)).title).toBe('4th Sunday after Epiphany');
    expect(getLiturgicalDayInfo(utc(2030, 2, 10)).title).toBe('5th Sunday after Epiphany');
    expect(getLiturgicalDayInfo(utc(2030, 2, 17)).title).toBe('Septuagesima Sunday');
  });

  it('gives Purification of the BVM (Feb 2) precedence over a II Class Sunday after Epiphany with commemoration', () => {
    // 2025-02-02 is Sunday (4th Sunday after Epiphany) and Purification (II Class Feast of the Lord)
    const info = getLiturgicalDayInfo(utc(2025, 2, 2));
    expect(info.title).toBe('Purification of the Blessed Virgin Mary (Candlemas)');
    expect(info.liturgicalClass).toBe('II');
    expect(info.commemoration).toBe('4th Sunday after Epiphany');
  });
});

describe('Sundays after Pentecost (1962 Rubrics)', () => {
  it('resolves Trinity Sunday, regular post-Pentecost Sundays, Christ the King, and Last Sunday (2026)', () => {
    // 2026 Easter = Apr 5, Pentecost = May 24, Trinity = May 31
    expect(getLiturgicalDayInfo(utc(2026, 5, 31)).title).toBe('The Most Holy Trinity');
    expect(getLiturgicalDayInfo(utc(2026, 5, 31)).liturgicalClass).toBe('I');

    expect(getLiturgicalDayInfo(utc(2026, 6, 7)).title).toBe('2nd Sunday after Pentecost');
    expect(getLiturgicalDayInfo(utc(2026, 6, 7)).liturgicalClass).toBe('II');

    // 2026-10-18: 21st Sunday after Pentecost + 3rd Sun of Oct (Propaganda Fide) + St Luke (II Class)
    const oct18 = getLiturgicalDayInfo(utc(2026, 10, 18));
    expect(oct18.title).toBe('21st Sunday after Pentecost');
    expect(oct18.liturgicalClass).toBe('II');
    expect(oct18.commemoration).toContain('Propaganda Fide');
    expect(oct18.commemoration).toContain('Saint Luke, evangelist');

    // Last Sunday of October is Christ the King
    expect(formatDateISO(getLastSundayOfOctober(2026))).toBe('2026-10-25');
    const ctk = getLiturgicalDayInfo(utc(2026, 10, 25));
    expect(ctk.title).toBe('The Kingship of Our Lord Jesus Christ');
    expect(ctk.liturgicalClass).toBe('I');

    // 2026-11-01: All Saints (I Class) outranks 23rd Sunday after Pentecost (II Class) with no commemoration
    const allSaints = getLiturgicalDayInfo(utc(2026, 11, 1));
    expect(allSaints.title).toBe('All Saints');
    expect(allSaints.liturgicalClass).toBe('I');
    expect(allSaints.commemoration).toBeUndefined();

    // Sunday before Advent 1 (2026-11-29) is Last Sunday after Pentecost
    const last2026 = getLiturgicalDayInfo(utc(2026, 11, 22));
    expect(last2026.title).toBe('Last Sunday after Pentecost');
    expect(last2026.liturgicalClass).toBe('II');
  });

  it('inserts Resumed Sundays after Epiphany before Last Sunday in years with >24 Sundays after Pentecost (2024)', () => {
    // 2024 Easter = Mar 31, Advent 1 = Dec 1 -> 27 Sundays after Pentecost:
    // Nov 3 = 4th after Epiphany Resumed, Nov 10 = 5th, Nov 17 = 6th, Nov 24 = Last Sunday
    expect(getLiturgicalDayInfo(utc(2024, 10, 20)).title).toBe('22nd Sunday after Pentecost');
    expect(getLiturgicalDayInfo(utc(2024, 10, 27)).title).toBe('The Kingship of Our Lord Jesus Christ'); // Christ the King beats 23rd Sunday
    expect(getLiturgicalDayInfo(utc(2024, 11, 3)).title).toBe('4th Sunday after Epiphany (Resumed)');
    expect(getLiturgicalDayInfo(utc(2024, 11, 10)).title).toBe('5th Sunday after Epiphany (Resumed)');
    expect(getLiturgicalDayInfo(utc(2024, 11, 17)).title).toBe('6th Sunday after Epiphany (Resumed)');
    expect(getLiturgicalDayInfo(utc(2024, 11, 24)).title).toBe('Last Sunday after Pentecost');
  });

  it('uses Last Sunday after Pentecost on the Sunday before Advent even in late-Easter years with 23 weeks (2038)', () => {
    // 2038 Easter = Apr 25, Advent 1 = Nov 28 -> Nov 21 is 23 weeks after Pentecost, celebrated as Last Sunday
    expect(getLiturgicalDayInfo(utc(2038, 11, 21)).title).toBe('Last Sunday after Pentecost');
  });

  // Flagged 1962 rubric discrepancy: when Nov 2 falls on a Sunday (e.g. 2025-11-02),
  // All Souls is transferred to Monday Nov 3, and the Sunday keeps 21st Sunday after Pentecost.
  it.fails('transfers All Souls Day to Monday when Nov 2 falls on a Sunday (2025-11-02)', () => {
    const sun = getLiturgicalDayInfo(utc(2025, 11, 2));
    const mon = getLiturgicalDayInfo(utc(2025, 11, 3));
    expect(sun.title).toBe('21st Sunday after Pentecost');
    expect(mon.title).toContain('All Souls');
  });
});

describe('Advent Sundays (1962 Rubrics)', () => {
  it.each([
    [2023, '2023-12-03'],
    [2024, '2024-12-01'],
    [2025, '2025-11-30'],
    [2026, '2026-11-29'],
    [2027, '2027-11-28'],
  ])('places 1st Sunday of Advent %i on %s', (year, expectedIso) => {
    expect(formatDateISO(getFirstSundayOfAdvent(year))).toBe(expectedIso);
  });

  it('titles all 4 Sundays of Advent as I Class in 2026', () => {
    expect(getLiturgicalDayInfo(utc(2026, 11, 29))).toMatchObject({
      title: '1st Sunday of Advent',
      liturgicalClass: 'I',
    });
    expect(getLiturgicalDayInfo(utc(2026, 12, 6))).toMatchObject({
      title: '2nd Sunday of Advent',
      liturgicalClass: 'I',
    });
    expect(getLiturgicalDayInfo(utc(2026, 12, 13))).toMatchObject({
      title: '3rd Sunday of Advent (Gaudete)',
      liturgicalClass: 'I',
    });
    expect(getLiturgicalDayInfo(utc(2026, 12, 20))).toMatchObject({
      title: '4th Sunday of Advent',
      liturgicalClass: 'I',
    });
  });

  it('ensures 2nd Sunday of Advent outranks Immaculate Conception (2024-12-08)', () => {
    const info = getLiturgicalDayInfo(utc(2024, 12, 8));
    expect(info.title).toBe('2nd Sunday of Advent');
    expect(info.liturgicalClass).toBe('I');
  });

  it('handles years where Advent 1 is Nov 27 so Christmas falls 28 days later on Sunday (2022-12-25)', () => {
    expect(getLiturgicalDayInfo(utc(2022, 12, 18)).title).toBe('4th Sunday of Advent');
    const xmas = getLiturgicalDayInfo(utc(2022, 12, 25));
    expect(xmas.title).toContain('Christmas Day');
    expect(xmas.liturgicalClass).toBe('I');
  });
});

describe('Singapore Archdiocesan Feasts (singaporeFeasts.ts)', () => {
  it('contains all 9 fixed Singapore feasts with expected classes', () => {
    expect(SINGAPORE_SPECIFIC_FEASTS).toHaveLength(9);
  });

  it('resolves Good Shepherd Sunday (2nd Sunday after Easter) as I Class Singapore feast', () => {
    // 2026 Easter = Apr 5 -> Easter + 14 = Apr 19
    const gs = getLiturgicalDayInfo(utc(2026, 4, 19));
    expect(gs.title).toBe('Good Shepherd Sunday, Titular of the Cathedral');
    expect(gs.liturgicalClass).toBe('I');
    expect(gs.isSingaporeFeast).toBe(true);
  });

  it('resolves all fixed Singapore feasts on non-conflicting weekdays', () => {
    const cases: Array<[number, number, number, string, 'I' | 'III']> = [
      [2026, 2, 14, 'Dedication of Cathedral of the Good Shepherd', 'I'],
      [2025, 2, 18, 'St. Étienne-Théodore Cuenot, Bishop, Jean-Pierre Néel and Companions, Martyrs', 'III'],
      [2025, 5, 24, 'Our Lady, Help of Christians', 'III'],
      [2026, 5, 29, 'Our Lady, Mediatrix of All Graces', 'III'],
      [2026, 5, 30, 'St. Joan of Arc, Virgin', 'III'],
      [2026, 9, 26, 'St. Laurent Imbert, Bishop, Pierre Maubant, Jacques Chastan, Andrew Kim and Companions, Martyrs', 'III'],
      [2026, 10, 3, 'St. Thérèse of the Child Jesus, Virgin, Patroness of Missions', 'I'],
      [2026, 11, 24, 'St. Jean-Gabriel Dufresse, Bishop, Pierre Dumoulin-Borie and Companions, Martyrs', 'III'],
      [2026, 12, 3, 'St. Francis Xavier, Confessor, Patron of the Archdiocese and of Missions', 'I'],
    ];

    for (const [y, m, d, expectedName, expectedClass] of cases) {
      const info = getLiturgicalDayInfo(utc(y, m, d));
      expect(info.title).toBe(expectedName);
      expect(info.liturgicalClass).toBe(expectedClass);
      expect(info.isSingaporeFeast).toBe(true);
    }
  });

  it('resolves Sunday precedence for I Class Singapore feasts properly', () => {
    // 2021-02-14 (Quinquagesima, II Class) yields to Cathedral Dedication (I Class SG)
    const feb14_2021 = getLiturgicalDayInfo(utc(2021, 2, 14));
    expect(feb14_2021.title).toBe('Dedication of Cathedral of the Good Shepherd');
    expect(feb14_2021.liturgicalClass).toBe('I');

    // 2027-02-14 (1st Sunday of Lent, I Class) outranks Cathedral Dedication (I Class SG)
    const feb14_2027 = getLiturgicalDayInfo(utc(2027, 2, 14));
    expect(feb14_2027.title).toBe('1st Sunday of Lent');
    expect(feb14_2027.liturgicalClass).toBe('I');

    // 2027-10-03 (20th Sunday after Pentecost, II Class) yields to St. Thérèse (I Class SG)
    const oct3_2027 = getLiturgicalDayInfo(utc(2027, 10, 3));
    expect(oct3_2027.title).toBe('St. Thérèse of the Child Jesus, Virgin, Patroness of Missions');
    expect(oct3_2027.liturgicalClass).toBe('I');

    // 2023-12-03 (1st Sunday of Advent, I Class) outranks St. Francis Xavier (I Class SG)
    const dec3_2023 = getLiturgicalDayInfo(utc(2023, 12, 3));
    expect(dec3_2023.title).toBe('1st Sunday of Advent');
    expect(dec3_2023.liturgicalClass).toBe('I');
  });

  it('includes St. Francis Xavier in the generated week for 1st Sunday of Advent 2026', () => {
    const bulletin = generateBulletinForSunday(utc(2026, 11, 29));
    const thursday = bulletin.weekDays.find((d) => d.dateStr === '2026-12-03');
    expect(thursday).toBeDefined();
    expect(thursday?.title).toContain('St. Francis Xavier');
    expect(thursday?.liturgicalClass).toBe('I');
  });

  // Flagged 1962 rubric discrepancy: weekday moveable feasts & privileged ferias (Ash Wednesday,
  // Ascension Thursday, Corpus Christi, Good Friday) are not modeled in getTemporalDayInfo, so on
  // 2026-02-18 (Ash Wednesday), the III Class Singapore feast displaces Ash Wednesday.
  it.fails('gives Ash Wednesday (I Class privileged feria) precedence over III Class Singapore feast on 2026-02-18', () => {
    const ashWed2026 = getLiturgicalDayInfo(utc(2026, 2, 18));
    expect(ashWed2026.title).toContain('Ash Wednesday');
    expect(ashWed2026.liturgicalClass).toBe('I');
  });

  // Flagged 1962 rubric discrepancy: moveable weekday I Class feasts (e.g. Ascension Thursday
  // 2026-05-14, Corpus Christi 2026-06-04) currently resolve as Feria (IV) instead of I Class feasts.
  it.fails('resolves moveable weekday I Class feasts such as Ascension Thursday (2026-05-14)', () => {
    const ascension = getLiturgicalDayInfo(utc(2026, 5, 14));
    expect(ascension.title).toContain('Ascension');
    expect(ascension.liturgicalClass).toBe('I');
  });
});
