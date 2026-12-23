import type { Journey } from '@/lib/routing';
import { localDay } from '@/lib/dates';
export function upcomingJourneys(journeys: Journey[], day: string, now = Date.now()) {
  return day === localDay(now) ? journeys.filter((j) => j.departureAt > now) : journeys;
}
