import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseDelays } from '@/lib/delays';
import { delayFor } from '@/lib/delay-types';
import { readFileSync } from 'node:fs';
const now = new Date('2026-11-09T11:35:00Z').getTime();
const html = readFileSync(new URL('./fixtures/delays.html', import.meta.url), 'utf8');
afterEach(() => vi.useRealTimers());
describe('official delay information', () => {
  it('parses the official published row and source time', () => {
    const f = parseDelays(html, now);
    expect(f.fresh).toBe(true);
    expect(f.updatedAt).toBe('2026-11-09T11:33:00.000Z');
    expect(f.records[0]).toMatchObject({
      number: '6344',
      minutes: 170,
      origin: 'Гречани',
      destination: 'Жмеринка-Пас.',
    });
  });
  it('does not equate an absent row to on time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const f = parseDelays(html, now);
    expect(delayFor(f, '9999', '2026-11-09', 'A', 'B').state).toBe('not_reported');
  });
  it('does not match a reverse direction or another date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const f = parseDelays(html, now);
    expect(delayFor(f, '6344', '2026-11-09', 'Жмеринка-Пас.', 'Гречани').state).toBe(
      'not_reported',
    );
    expect(delayFor(f, '6344', '2026-11-10', 'Гречани', 'Жмеринка-Пас.').state).toBe('future');
    expect(delayFor(f, '6344', '2026-11-09', 'Гречани', 'Жмеринка-Пас.').state).toBe('delayed');
  });
  it('marks stale data unknown', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now + 3600000);
    const f = parseDelays(html, now + 3600000);
    expect(f.fresh).toBe(false);
    expect(delayFor(f, '6344', '2026-11-09', 'Гречани', 'Жмеринка-Пас.').state).toBe('unknown');
  });
  it('fails closed on changed source markup', () => {
    expect(() => parseDelays('<html>unavailable</html>', now)).toThrow();
  });
});

it('does not mark a future date as a source outage', () => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  const f = { ...parseDelays(html, now), available: false, fresh: false };
  expect(delayFor(f, '6344', '2026-11-10', 'Гречани', 'Жмеринка-Пас.').state).toBe('future');
});
it('assigns old undated rows to the publication date, not today', () => {
  const nextDay = new Date('2026-11-10T11:35:00Z').getTime();
  expect(parseDelays(html, nextDay).records[0].serviceDay).toBe('2026-11-09');
});

it('infers the previous year for a December publication read in January', () => {
  const page = html.replace('09 листопада 13:33', '31 грудня 23:58');
  expect(parseDelays(page, new Date('2027-01-01T00:00:00+02:00').getTime()).updatedAt).toBe(
    '2026-12-31T21:58:00.000Z',
  );
});

it('retains published stop delays and their forecasts', () => {
  const page = readFileSync(new URL('./fixtures/delays-stops.html', import.meta.url), 'utf8');
  const parsed = parseDelays(page, new Date('2026-11-09T12:24:00Z').getTime());
  expect(parsed.records[0].stops?.length).toBeGreaterThan(5);
  expect(parsed.records[0].stops?.[0].passed).toBe(true);
  expect(parsed.records[0].stops?.at(-1)?.minutes).toBeGreaterThan(0);
});
