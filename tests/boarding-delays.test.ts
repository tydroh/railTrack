import { afterEach, describe, expect, it, vi } from 'vitest';
import { boardingDelayFor, type DelayFeed } from '@/lib/delay-types';
import { kyivTime } from '@/lib/dates';
const input = {
  number: '6008',
  serviceDay: '2026-11-09',
  departureAt: kyivTime('2026-11-09', 398),
  origin: 'Трускавець',
  destination: 'Львів-Приміський',
  boarding: 'з.п. Болехівці',
};
function feed(minutes: number | null = 20, passed = false): DelayFeed {
  return {
    available: true,
    fresh: true,
    checkedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sourceUrl: 'https://uz-vezemo.uz.gov.ua/suburban-delayform',
    message: '',
    records: [
      {
        number: '6008',
        origin: 'Трускавець',
        destination: 'Львів',
        serviceDay: '2026-11-09',
        minutes: 60,
        status: 'В дорозі',
        forecast: '09:45',
        planned: '08:45',
        stops: [{ name: 'БОЛЕХІВЦІ', minutes, forecast: '06:58', planned: '06:38', passed }],
      },
    ],
  };
}
afterEach(() => vi.useRealTimers());
describe('only real relevant notifications', () => {
  it('uses the boarding station delay instead of the terminal delay', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-09T04:00:00Z'));
    const result = boardingDelayFor(feed(), input);
    expect(result?.minutes).toBe(20);
    expect(result?.title).toContain('Болехівці');
    expect(result?.detail).toContain('06:58');
  });
  it('hides zero, passed boarding stops, missing trains and future services', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-09T04:00:00Z'));
    expect(boardingDelayFor(feed(0), input)).toBeNull();
    expect(boardingDelayFor(feed(20, true), input)).toBeNull();
    expect(boardingDelayFor({ ...feed(), records: [] }, input)).toBeNull();
    expect(
      boardingDelayFor(feed(), {
        ...input,
        departureAt: kyivTime('2026-11-10', 398),
        serviceDay: '2026-11-10',
      }),
    ).toBeNull();
  });
  it('labels terminal-only data without inventing a boarding forecast', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-09T04:00:00Z'));
    const result = boardingDelayFor(feed(null), input);
    expect(result?.detail).toContain('кінцевого пункту');
    expect(result?.detail).not.toContain('Очікуване прибуття');
  });
});

it('retains a stale delay as a historical warning, never a live forecast', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-09T04:00:00Z'));
  const result = boardingDelayFor({ ...feed(), fresh: false }, input);
  expect(result?.stale).toBe(true);
  expect(result?.minutes).toBe(20);
  expect(result?.detail).toContain('поточний статус не підтверджено');
  expect(result?.detail).not.toContain('06:58');
});
it('matches the source Lviv name to Lviv main for train 6096/6095 and Verba boarding', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-09T18:00:00Z'));
  const f = feed();
  f.records = [
    {
      ...f.records[0],
      number: '6096',
      origin: 'Львів',
      destination: 'Здолбунів-Пас.',
      minutes: 39,
      stops: [{ name: 'ВЕРБА', minutes: 39, forecast: '21:37', planned: '20:58', passed: false }],
    },
  ];
  expect(
    boardingDelayFor(f, {
      number: '6096/6095',
      serviceDay: '2026-11-09',
      departureAt: kyivTime('2026-11-09', 1271),
      origin: 'Львів-Головний',
      destination: 'Здолбунів-Пас.',
      boarding: 'Верба',
    })?.minutes,
  ).toBe(39);
});
