import { describe, it, expect } from 'vitest';
import {
  calendarMask,
  validateSnapshot,
  timetableFingerprint,
  trainIdentity,
  type OfficialTrain,
  type OfficialSnapshot,
} from '@/lib/timetable-sync-policy';
const train: OfficialTrain = {
  id: '123',
  number: '6011',
  title: 'A — B',
  sourceUrl: 'https://swrailway.gov.ua/timetable/eltrain3-3/?tid=123',
  startsOn: '2026-11-01',
  endsOn: '2026-12-12',
  calendarText: 'щоденно',
  stops: [
    {
      stationCode: '1',
      name: 'A',
      region: 'Region',
      arrivalMinutes: null,
      departureMinutes: 600,
      distanceKm: 0,
    },
    {
      stationCode: '2',
      name: 'B',
      region: 'Region',
      arrivalMinutes: 660,
      departureMinutes: null,
      distanceKm: 40,
    },
  ],
};
const snapshot = (): OfficialSnapshot => ({
  checkedAt: '2026-11-09T12:00:00Z',
  directions: [{ id: '1' }],
  trains: [structuredClone(train)],
  excluded: [],
});
describe('official timetable synchronization safeguards', () => {
  it('accepts complete known calendars and stable fingerprints', () => {
    expect(validateSnapshot(snapshot()).trains).toHaveLength(1);
    expect(calendarMask('крім нд.')).toBe('1111110');
    expect(timetableFingerprint(train)).toBe(timetableFingerprint(structuredClone(train)));
  });
  it('detects changed times/calendars while retaining station identity', () => {
    const changed = structuredClone(train);
    changed.stops[1].arrivalMinutes = 665;
    expect(timetableFingerprint(changed)).not.toBe(timetableFingerprint(train));
    expect(trainIdentity(changed)).toBe(trainIdentity(train));
    changed.calendarText = 'крім нд.';
    expect(timetableFingerprint(changed)).not.toBe(timetableFingerprint(train));
  });
  it('rejects incomplete coverage, invalid calendars, backwards time and duplicate stop records', () => {
    const incomplete = snapshot();
    incomplete.excluded = [{ id: 'broken' }];
    expect(() => validateSnapshot(incomplete)).toThrow();
    const bad = snapshot();
    bad.trains[0].calendarText = 'іноді';
    expect(() => validateSnapshot(bad)).toThrow();
    bad.trains[0] = structuredClone(train);
    bad.trains[0].stops[1].arrivalMinutes = 599;
    expect(() => validateSnapshot(bad)).toThrow();
    bad.trains[0] = structuredClone(train);
    bad.trains[0].stops.push(structuredClone(bad.trains[0].stops[1]));
    expect(() => validateSnapshot(bad)).toThrow();
    const loop = snapshot();
    loop.trains[0].stops.push({
      ...structuredClone(train.stops[0]),
      arrivalMinutes: 700,
      departureMinutes: null,
      distanceKm: 80,
    });
    expect(validateSnapshot(loop).trains).toHaveLength(1);
  });
  it('rejects untrusted source URLs and invalid coordinates', () => {
    const bad = snapshot();
    bad.trains[0].sourceUrl = 'https://other.invalid';
    expect(() => validateSnapshot(bad)).toThrow();
    const coords = snapshot();
    coords.coordinates = [{ stationCode: '1', latitude: 999, longitude: 24 }];
    expect(() => validateSnapshot(coords)).toThrow();
  });
});
