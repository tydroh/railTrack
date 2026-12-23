import { describe, expect, it } from 'vitest';
import { operatesOn } from '@/lib/schedules';
import { dayDate } from '@/lib/dates';
import type { CalendarException, ServiceCalendar } from '@prisma/client';
function calendar(mask: string, exceptions: Partial<CalendarException>[] = []) {
  return {
    id: 'c1',
    name: 'Тест',
    weekdays: mask,
    startsOn: dayDate('2026-11-01'),
    endsOn: dayDate('2026-12-31'),
    exceptions: exceptions.map(
      (x) => ({ ...x, calendarId: 'c1', id: 'x', note: '' }) as CalendarException,
    ),
  } as ServiceCalendar & { exceptions: CalendarException[] };
}
describe('календар курсування', () => {
  it('працює в будні', () => {
    expect(operatesOn(calendar('1111100'), '2026-11-09')).toBe(true);
    expect(operatesOn(calendar('1111100'), '2026-11-08')).toBe(false);
  });
  it('виняток може додати рейс у неділю', () => {
    expect(
      operatesOn(
        calendar('1111100', [{ day: dayDate('2026-11-08'), operates: true }]),
        '2026-11-08',
      ),
    ).toBe(true);
  });
  it('виняток може скасувати рейс', () => {
    expect(
      operatesOn(
        calendar('1111111', [{ day: dayDate('2026-11-10'), operates: false }]),
        '2026-11-10',
      ),
    ).toBe(false);
  });
  it('не працює за межами періоду', () => {
    expect(operatesOn(calendar('1111111'), '2027-01-01')).toBe(false);
  });
});
