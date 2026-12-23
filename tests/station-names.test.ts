import { it, expect } from 'vitest';
import { stationLatin } from '@/lib/station-names';
import { stationSchema } from '@/lib/validation';
it('keeps Latin codes separate from transliterated names', () => {
  expect(stationLatin('Дрогобич')).toBe('Drohobych');
  expect(stationLatin('Трускавець')).toBe('Truskavets');
  expect(stationLatin('Львів')).toBe('Lviv');
  expect(stationLatin('Ясениця')).toBe('Yasenytsia');
});
it('accepts an optional editable English name without replacing the code', () => {
  const s = stationSchema.parse({
    name: 'Дрогобич',
    nameEn: 'Drohobych',
    code: 'UZ-3515',
    slug: 'uz-station-3515',
    region: 'Львівська область',
  });
  expect(s.nameEn).toBe('Drohobych');
  expect(s.code).toBe('UZ-3515');
});
