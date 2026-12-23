import { localDay, shiftDay } from '@/lib/dates';
import {
  stationKey,
  type DelayHistory,
  type DelayHistoryProfile,
  type DelayRecord,
} from '@/lib/delay-types';
export type SnapshotInput = { sourceUpdatedAt: Date; firstSeenAt: Date; records: unknown };
export function summarizeHistory(
  snapshots: SnapshotInput[],
  startedAt: Date | null,
  lastPollAt: Date | null,
  now = Date.now(),
): DelayHistory {
  const today = localDay(now),
    cutoff = shiftDay(today, -6),
    days = new Set<string>(),
    days7 = new Set<string>();
  const profiles = new Map<string, DelayHistoryProfile>();
  for (const snapshot of snapshots) {
    const observed = localDay(snapshot.sourceUpdatedAt.getTime());
    days.add(observed);
    if (observed >= cutoff && observed <= today) days7.add(observed);
    if (!Array.isArray(snapshot.records)) continue;
    for (const r of snapshot.records as DelayRecord[]) {
      if (
        typeof r.number !== 'string' ||
        typeof r.origin !== 'string' ||
        typeof r.destination !== 'string' ||
        !Number.isFinite(r.minutes) ||
        r.minutes <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(r.serviceDay)
      )
        continue;
      const key = [r.number, stationKey(r.origin), stationKey(r.destination)].join('|');
      const profile = profiles.get(key) ?? {
        number: r.number,
        origin: r.origin,
        destination: r.destination,
        days: [],
      };
      const existing = profile.days.find((d) => d.day === r.serviceDay);
      if (existing) existing.maxMinutes = Math.max(existing.maxMinutes, r.minutes);
      else profile.days.push({ day: r.serviceDay, maxMinutes: r.minutes });
      profiles.set(key, profile);
    }
  }
  return {
    available: true,
    startedAt: startedAt?.toISOString() ?? null,
    observedDays: days.size,
    observedDays7: days7.size,
    snapshots: snapshots.length,
    lastPollAt: lastPollAt?.toISOString() ?? null,
    profiles: [...profiles.values()],
  };
}
