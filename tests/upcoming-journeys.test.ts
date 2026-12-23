import { it, expect } from 'vitest';
import { upcomingJourneys } from '@/lib/upcoming-journeys';
import { kyivTime } from '@/lib/dates';
import type { Journey } from '@/lib/routing';
it('hides departed journeys at boarding time only on today', () => {
  const now = kyivTime('2026-11-09', 19 * 60);
  const past = { departureAt: now - 1 } as Journey,
    future = { departureAt: now + 1 } as Journey;
  expect(upcomingJourneys([past, future], '2026-11-09', now)).toEqual([future]);
  expect(upcomingJourneys([past, future], '2026-11-10', now)).toHaveLength(2);
});
