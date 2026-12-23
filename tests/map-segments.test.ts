import { it, expect } from 'vitest';
import { mapSegments, type GeoStop } from '@/lib/map-segments';
const p = (sequence: number, latitude: number | null = 49): GeoStop => ({
  stationId: String(sequence),
  name: String(sequence),
  sequence,
  latitude,
  longitude: 24,
});
it('does not bridge missing station coordinates', () => {
  const s = mapSegments([p(1), p(2), p(3, null), p(4), p(5)]);
  expect(s).toHaveLength(2);
  expect(s.map((r) => r.positions.length)).toEqual([2, 2]);
});
it('separates the selected segment from the rest of the train route', () => {
  const s = mapSegments([p(1), p(2), p(3), p(4), p(5)], 2, 4);
  expect(s.map((r) => r.selected)).toEqual([false, true, false]);
  expect(s[1].positions).toHaveLength(3);
});
it('does not invent a line for an isolated known point', () =>
  expect(mapSegments([p(1, null), p(2), p(3, null)])).toEqual([]));
