import { describe, expect, it } from 'vitest';
import {
  formatMinutes,
  isIsoDay,
  kyivTime,
  localClock,
  localDay,
  minutesOfClock,
  shiftDay,
  weekdaysIndex,
} from '@/lib/dates';

describe('українські календарні дати', () => {
  it('відхиляє неможливі дати', () => {
    expect(isIsoDay('2026-02-30')).toBe(false);
    expect(isIsoDay('2026-11-08')).toBe(true);
    expect(isIsoDay('08-11-2026')).toBe(false);
  });
  it('переходить через кінець місяця', () => {
    expect(shiftDay('2026-11-30', 1)).toBe('2026-12-01');
  });
  it('порядок днів: понеділок=0, неділя=6', () => {
    expect(weekdaysIndex('2026-11-09')).toBe(0);
    expect(weekdaysIndex('2026-11-08')).toBe(6);
  });
  it('допускає поїзди після опівночі у форматі 25:10', () => {
    expect(minutesOfClock('25:10')).toBe(1510);
    expect(formatMinutes(1510)).toBe('25:10');
    expect(localDay(kyivTime('2026-11-08', 1510))).toBe('2026-11-09');
    expect(localClock(kyivTime('2026-11-08', 1510))).toBe('01:10');
  });
  it('відхиляє некоректний час', () => {
    expect(minutesOfClock('24:90')).toBeNull();
    expect(minutesOfClock('48:00')).toBeNull();
  });
});
