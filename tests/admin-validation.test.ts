import { describe, expect, it } from 'vitest';
import { validateStops } from '@/lib/admin';
describe('перевірка зупинок при імпорті', () => {
  it('приймає послідовність через північ', () => {
    expect(
      validateStops([
        { stationCode: 'A', arrival: null, departure: '23:50' },
        { stationCode: 'B', arrival: '24:20', departure: '24:25' },
        { stationCode: 'C', arrival: '25:00', departure: null },
      ]),
    ).toHaveLength(3);
  });
  it('забороняє відправлення раніше прибуття', () => {
    expect(() =>
      validateStops([
        { stationCode: 'A', arrival: null, departure: '12:00' },
        { stationCode: 'B', arrival: '13:00', departure: '12:58' },
      ]),
    ).toThrow();
  });
  it('забороняє повтори станцій', () => {
    expect(() =>
      validateStops([
        { stationCode: 'A', arrival: null, departure: '12:00' },
        { stationCode: 'A', arrival: '13:00', departure: null },
      ]),
    ).toThrow();
  });
});
it('preserves zero kilometrage and rejects distances going backwards', () => {
  const valid = validateStops([
    { stationCode: 'A', arrival: null, departure: '12:00', distanceKm: 0 },
    { stationCode: 'B', arrival: '13:00', departure: null, distanceKm: 12.5 },
  ]);
  expect(valid.map((s) => s.distanceKm)).toEqual([0, 12.5]);
  expect(() =>
    validateStops([
      { stationCode: 'A', arrival: null, departure: '12:00', distanceKm: 20 },
      { stationCode: 'B', arrival: '13:00', departure: null, distanceKm: 10 },
    ]),
  ).toThrow('кілометраж');
});
