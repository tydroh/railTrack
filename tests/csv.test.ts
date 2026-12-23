import Papa from 'papaparse';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { csvCell, csvDocument, summaryCsv, stopsCsv } from '@/lib/csv';
import type { Journey } from '@/lib/routing';
import { findJourneys } from '@/lib/routing';
import { kyivTime } from '@/lib/dates';
import type { Trip } from '@/lib/schedules';
function journey(): Journey {
  const t: Trip = {
    id: 't',
    scheduleId: 's',
    serviceDay: '2026-11-09',
    trainId: 't',
    number: '6011',
    title: 'A — C',
    type: 'Приміський',
    name: 'A — C',
    demo: false,
    verified: true,
    sourceName: 'Офіційний розклад',
    sourceUrl: 'https://lv.uz.gov.ua/?page_id=24',
    checkedAt: null,
    eventMessage: null,
    delayMinutes: 0,
    stops: [
      ['A', null, 600],
      ['B', 620, 621],
      ['C', 640, null],
    ].map((p, i) => ({
      stationId: String(p[0]),
      stationName: String(p[0]),
      stationSlug: String(p[0]),
      code: String(p[0]),
      sequence: i + 1,
      arrivalAt: p[1] === null ? null : kyivTime('2026-11-09', Number(p[1])),
      departureAt: p[2] === null ? null : kyivTime('2026-11-09', Number(p[2])),
    })),
  };
  return findJourneys([t], {
    from: 'A',
    to: 'B',
    date: '2026-11-09',
    time: '00:00',
    mode: 'depart',
    sort: 'earliest',
    maxTransfers: 0,
  })[0];
}
describe('CSV downloads', () => {
  it('uses UTF-8 BOM, a consistent delimiter and CRLF', () => {
    const text = csvDocument([
      ['Станція', 'Час'],
      ['Дрогобич', '15:24'],
    ]);
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text).toContain('"Станція";"Час"');
    expect(text).toContain(String.fromCharCode(13, 10));
  });
  it('escapes quotes and guards spreadsheet formulas even after whitespace', () => {
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(csvCell(' =1+2')).toContain("' =1+2");
  });
  it('exports the complete train route and marks boarding and exit', () => {
    const text = stopsCsv([journey()]);
    expect(text).toContain('"C"');
    expect(text).toContain('"Вихід"');
    expect(text).toContain('"Поза вашою ділянкою"');
    expect(text.split(String.fromCharCode(13, 10))).toHaveLength(4);
    expect(summaryCsv([journey()])).toContain('"6011"');
  });
});
it('exports source kilometrage including the initial zero', () => {
  const j = journey();
  j.legs[0].fullStops.forEach((s, i) => {
    s.distanceKm = i * 10;
  });
  const text = stopsCsv([j]);
  expect(text).toContain('Км від початкової станції');
  const lines = text.split(String.fromCharCode(13, 10));
  expect(lines[1].endsWith(';"0"')).toBe(true);
  expect(lines[2].endsWith(';"10"')).toBe(true);
});

it('opens the import template as UTF-8 and round-trips all ten columns', () => {
  const bytes = readFileSync(new URL('../public/import-example.csv', import.meta.url));
  expect([...bytes.subarray(0, 3)]).toEqual([239, 187, 191]);
  const parsed = Papa.parse<Record<string, string>>(bytes.toString('utf8'), {
    header: true,
    skipEmptyLines: true,
  });
  expect(parsed.errors).toEqual([]);
  expect(parsed.meta.delimiter).toBe(';');
  expect(parsed.meta.fields).toHaveLength(10);
  expect(parsed.data).toHaveLength(3);
  expect(parsed.data[0].title).toBe('Тестовий маршрут');
  expect(parsed.data[0].routeName).toBe('Львів — Стрий');
  expect(parsed.data[0].trainNumber).toBe('DEMO-900');
});
