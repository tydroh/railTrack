import { minimumConnectionMinutes } from '@/lib/station-transfers';
import { db } from '@/lib/db';
import { scheduleInclude, expandSchedule, type FullSchedule, type Trip } from '@/lib/schedules';
import { findJourneys, type Journey } from '@/lib/routing';
import { enrichNotices, deriveScheduleChanges, relevantNotices } from '@/lib/route-notices';
import { todayKyiv, isoDay, shiftDay, dayDate, localDay, localClock, kyivTime } from '@/lib/dates';
import type { SearchQuery } from '@/lib/validation';
export function calendarCandidateDays(schedules: FullSchedule[], base: string) {
  const end = schedules
    .map((s) => isoDay(s.endsOn))
    .filter((d) => d >= base)
    .sort()
    .at(-1);
  if (!end) return [];
  const bounds = new Set([base, shiftDay(end, 1)]);
  for (const s of schedules) {
    for (const d of [
      isoDay(s.startsOn),
      shiftDay(isoDay(s.endsOn), 1),
      isoDay(s.calendar.startsOn),
      shiftDay(isoDay(s.calendar.endsOn), 1),
      ...s.calendar.exceptions.flatMap((e) => [isoDay(e.day), shiftDay(isoDay(e.day), 1)]),
      ...s.events.flatMap((e) => [isoDay(e.serviceDay), shiftDay(isoDay(e.serviceDay), 1)]),
    ])
      if (d >= base && d <= shiftDay(end, 1)) bounds.add(d);
  }
  const sorted = [...bounds].sort(),
    days = new Set<string>();
  for (let i = 0; i < sorted.length - 1; i++)
    for (let n = 0; n < 7; n++) {
      const day = shiftDay(sorted[i], n);
      if (day >= sorted[i + 1]) break;
      days.add(day);
    }
  return [...days].sort();
}
const cache = new Map<string, { at: number; results: Journey[] }>();
const pending = new Map<string, Promise<Journey[]>>();
export async function calendarJourneys(query: SearchQuery): Promise<Journey[]> {
  const base = todayKyiv(),
    key = JSON.stringify({ ...query, date: base });
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60000) return hit.results;
  if (pending.has(key)) return pending.get(key)!;
  const task = (async () => {
    const schedules = await db.schedule.findMany({
      where: {
        status: 'PUBLISHED',
        train: { active: true },
        source: { kind: { not: 'DEMO' } },
        endsOn: { gte: dayDate(base) },
      },
      include: scheduleInclude,
      orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
    });
    const stored = await db.changeNotice.findMany({
      where: { active: true, verified: true, sourceUrl: { not: null } },
    });
    const candidates = calendarCandidateDays(schedules, base),
      notices = [
        ...deriveScheduleChanges(schedules),
        ...stored.map((n) => ({
          ...n,
          sourceUrl: n.sourceUrl!,
          startsOn: n.startsOn ? isoDay(n.startsOn) : null,
          endsOn: n.endsOn ? isoDay(n.endsOn) : null,
        })),
      ],
      tripCache = new Map<string, Trip[]>();
    function trips(day: string) {
      const cached = tripCache.get(day);
      if (cached) return cached;
      const found: Trip[] = [],
        seen = new Set<string>();
      for (const s of schedules) {
        if (seen.has(s.trainId) || day < isoDay(s.startsOn) || day > isoDay(s.endsOn)) continue;
        seen.add(s.trainId);
        const t = expandSchedule(s, day);
        if (t) {
          t.notices = relevantNotices(
            enrichNotices(notices, schedules),
            day,
            t.trainId,
            t.scheduleId,
            t.stops.map((s) => s.stationId),
            true,
          );
          found.push(t);
        }
      }
      tripCache.set(day, found);
      return found;
    }
    const templates = new Map<string, Journey>();
    for (const day of candidates) {
      const runs = [...trips(shiftDay(day, -1)), ...trips(day), ...trips(shiftDay(day, 1))];
      for (const j of findJourneys(runs, { ...query, date: day }, 100)) {
        const k = j.legs
          .map((l) =>
            [
              l.scheduleId,
              l.fromSequence,
              l.toSequence,
              Math.round((dayDate(l.serviceDay!).getTime() - dayDate(day).getTime()) / 86400000),
              localClock(l.departureAt),
              localClock(l.arrivalAt),
              l.delayMinutes,
            ].join(':'),
          )
          .join('|');
        if (!templates.has(k)) templates.set(k, j);
      }
    }
    const byId = new Map(schedules.map((s) => [s.id, s]));
    const answer: Journey[] = [];
    for (const j of templates.values()) {
      const example = localDay(j.departureAt),
        offsets = j.legs.map((l) =>
          Math.round((dayDate(l.serviceDay!).getTime() - dayDate(example).getTime()) / 86400000),
        );
      const last = schedules
        .map((s) => isoDay(s.endsOn))
        .sort()
        .at(-1)!;
      const dates: string[] = [];
      for (let day = base; day <= last; day = shiftDay(day, 1)) {
        let previousArrival: number | null = null,
          firstDeparture: number | null = null,
          lastArrival: number | null = null,
          valid = true;
        for (const [i, leg] of j.legs.entries()) {
          const sd = shiftDay(day, offsets[i]);
          const active = trips(sd).find((t) => t.trainId === leg.trainId);
          if (!active || active.scheduleId !== leg.scheduleId) {
            valid = false;
            break;
          }
          const a = active.stops.find((s) => s.sequence === leg.fromSequence)?.departureAt,
            b = active.stops.find((s) => s.sequence === leg.toSequence)?.arrivalAt;
          if (
            a == null ||
            b == null ||
            localClock(a) !== localClock(leg.departureAt) ||
            localClock(b) !== localClock(leg.arrivalAt)
          ) {
            valid = false;
            break;
          }
          if (
            previousArrival !== null &&
            (a - previousArrival <
              minimumConnectionMinutes(j.legs[i - 1].toId, leg.fromId) * 60000 ||
              a - previousArrival > (query.maxWaitMinutes ?? 480) * 60000)
          ) {
            valid = false;
            break;
          }
          firstDeparture ??= a;
          lastArrival = b;
          previousArrival = b;
        }
        if (valid && firstDeparture !== null && lastArrival !== null) {
          const minutes = +query.time.slice(0, 2) * 60 + +query.time.slice(3);
          const threshold = kyivTime(day, minutes);
          if (lastArrival - firstDeparture > 24 * 3600000) continue;
          if (
            query.mode === 'depart' &&
            (localDay(firstDeparture) !== day || firstDeparture < threshold)
          )
            continue;
          if (query.mode === 'arrive' && (localDay(lastArrival) !== day || lastArrival > threshold))
            continue;
          dates.push(day);
        }
      }
      if (dates.length)
        answer.push({
          ...j,
          calendar: { dates, startsOn: dates[0], endsOn: dates.at(-1)!, exampleDate: example },
        });
    }
    answer.sort(
      (a, b) =>
        a.calendar!.startsOn.localeCompare(b.calendar!.startsOn) || a.departureAt - b.departureAt,
    );
    const result = answer.slice(0, 35);
    if (cache.size >= 8) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), results: result });
    return result;
  })();
  pending.set(key, task);
  try {
    return await task;
  } finally {
    pending.delete(key);
  }
}
