import { it, expect } from 'vitest';
import { locationScore } from '@/lib/location-search';
const one = { name: 'з.п. Щирець І', aliases: 'Щирець І', region: 'Україна » Львівська область' },
  two = { name: 'Щирець ІІ', aliases: 'Щирець ІІ', region: one.region };
it('distinguishes an exact first station from its second station prefix', () => {
  expect(locationScore(one, 'з.п. Щирець І')).toBe(0);
  expect(locationScore(two, 'з.п. Щирець І')).not.toBe(0);
  expect(locationScore(one, 'Щирець 1')).toBe(0);
  expect(locationScore(two, 'Щирець 2')).toBe(0);
});
it('allows a broad town query to find both stops', () => {
  expect(locationScore(one, 'Щирець')).toBeLessThan(99);
  expect(locationScore(two, 'Щирець')).toBeLessThan(99);
});
