import { describe, expect, it } from 'vitest';
import { locationScore } from '@/lib/location-search';
import { searchSchema } from '@/lib/validation';
describe('lookup and defaults', () => {
  it('defaults to direct trains at the API boundary', () => {
    expect(
      searchSchema.parse({ from: 'a', to: 'b', date: '2026-11-09', time: '00:00' }).maxTransfers,
    ).toBe(0);
  });
  it('recognizes a stop name without the stop prefix', () => {
    expect(
      locationScore(
        { name: 'з.п. Болехівці', aliases: '', region: 'Україна » Львівська область' },
        'Болехівці',
      ),
    ).toBe(0);
  });
  it('does not match every station in a province as a city', () => {
    expect(
      locationScore({ name: 'Стрий', aliases: '', region: 'Україна » Львівська область' }, 'Львів'),
    ).toBe(99);
  });
  it('includes an explicitly recorded city in source geography', () => {
    expect(
      locationScore(
        { name: 'Підзамче', aliases: '', region: 'Львівська область » Львів' },
        'Львів',
      ),
    ).toBe(4);
  });
});
