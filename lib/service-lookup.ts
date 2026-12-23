import {
  enrichNotices,
  deriveScheduleChanges,
  relevantNotices,
  type RouteNotice,
} from '@/lib/route-notices';
import { db } from '@/lib/db';
import { scheduleInclude, expandSchedule, operatesOn, type FullSchedule } from '@/lib/schedules';
import {
  dayDate,
  isoDay,
  shiftDay,
  todayKyiv,
  localDay,
  localClock,
  formatMinutes,
} from '@/lib/dates';
export type ServiceLookupRow = {
  key: string;
  scheduleId?: string;
  trainId: string;
  number: string;
  title: string;
  stationName: string;
  stationSlug: string;
  arrival: string;
  departure: string;
  calendar: string;
  startsOn: string;
  endsOn: string;
  serviceDay: string;
  canceled?: boolean;
  notices?: RouteNotice[];
};
function planClock(value: number | null) {
  return value == null
    ? '—'
    : `${formatMinutes(value % 1440)}${value >= 1440 ? ` (+${Math.floor(value / 1440)} дн.)` : ''}`;
}
function actualClock(value: number | null, date: string) {
  return value == null
    ? '—'
    : `${localClock(value)}${localDay(value) !== date ? ` (${localDay(value).slice(5).split('-').reverse().join('.')})` : ''}`;
}
function calendar(s: FullSchedule) {
  if (s.source.kind === 'OFFICIAL') return s.calendar.name;
  const names = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
  return s.calendar.weekdays === '1111111'
    ? 'щодня'
    : names.filter((_, i) => s.calendar.weekdays[i] === '1').join(', ');
}
function routeDay(s: FullSchedule) {
  let d = todayKyiv() > isoDay(s.startsOn) ? todayKyiv() : isoDay(s.startsOn);
  for (let i = 0; i < 7; i++) {
    const candidate = shiftDay(d, i);
    if (candidate <= isoDay(s.endsOn) && operatesOn(s.calendar, candidate)) return candidate;
  }
  return d;
}
export async function lookupServices({
  stationIds,
  number,
  date,
}: {
  stationIds?: string[];
  number?: string;
  date: string | null;
}): Promise<ServiceLookupRow[]> {
  const schedules = await db.schedule.findMany({
    where: {
      status: 'PUBLISHED',
      source: { kind: { not: 'DEMO' } },
      ...(stationIds ? { route: { stops: { some: { stationId: { in: stationIds } } } } } : {}),
      train: {
        active: true,
        ...(number ? { number: { contains: number, mode: 'insensitive' as const } } : {}),
      },
    },
    include: scheduleInclude,
    orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
  });
  const stored = await db.changeNotice.findMany({
    where: {
      active: true,
      verified: true,
      sourceUrl: { not: null },
      kind: { in: ['SCHEDULE', 'CANCEL', 'INFO'] },
    },
  });
  const notices: RouteNotice[] = [
    ...deriveScheduleChanges(schedules),
    ...stored.map((n) => ({
      ...n,
      sourceUrl: n.sourceUrl!,
      startsOn: n.startsOn ? isoDay(n.startsOn) : null,
      endsOn: n.endsOn ? isoDay(n.endsOn) : null,
    })),
  ];
  const rows: ServiceLookupRow[] = [];
  const enrichedNotices = enrichNotices(notices, schedules);
  if (date) {
    for (const serviceDay of [shiftDay(date, -1), date, shiftDay(date, 1)]) {
      const seen = new Set<string>();
      for (const s of schedules) {
        if (seen.has(s.trainId) || serviceDay < isoDay(s.startsOn) || serviceDay > isoDay(s.endsOn))
          continue;
        seen.add(s.trainId);
        const canceled = s.events.some((e) => isoDay(e.serviceDay) === serviceDay && e.canceled);
        const trip = expandSchedule(
          canceled
            ? { ...s, events: s.events.filter((e) => isoDay(e.serviceDay) !== serviceDay) }
            : s,
          serviceDay,
        );
        if (!trip) continue;
        const matches = stationIds
          ? trip.stops.filter((stop) => stationIds.includes(stop.stationId))
          : [trip.stops[0]];
        for (const stop of matches) {
          const arr = stationIds ? stop.arrivalAt : trip.stops.at(-1)!.arrivalAt,
            dep = stop.departureAt;
          if (
            stationIds
              ? !(
                  (arr !== null && localDay(arr) === date) ||
                  (dep !== null && localDay(dep) === date)
                )
              : dep === null || localDay(dep) !== date
          )
            continue;
          rows.push({
            key: trip.id + stop.stationId,
            scheduleId: s.id,
            trainId: s.trainId,
            number: trip.number,
            title: trip.title,
            stationName: stop.stationName,
            stationSlug: stop.stationSlug,
            arrival: actualClock(arr, date),
            departure: actualClock(dep, date),
            calendar: calendar(s),
            startsOn: isoDay(s.startsOn),
            endsOn: isoDay(s.endsOn),
            serviceDay,
            canceled,
            notices: relevantNotices(
              enrichedNotices,
              serviceDay,
              s.trainId,
              s.id,
              trip.stops.map((x) => x.stationId),
              true,
            ),
          });
        }
      }
    }
  } else
    for (const s of schedules) {
      const stops = stationIds
        ? s.route.stops.filter((stop) => stationIds.includes(stop.stationId))
        : [s.route.stops[0]];
      for (const stop of stops)
        rows.push({
          key: s.id + stop.stationId,
          scheduleId: s.id,
          trainId: s.trainId,
          number: s.train.number,
          title: s.train.title,
          stationName: stop.station.name,
          stationSlug: stop.station.slug,
          arrival: planClock(
            stationIds ? stop.arrivalMinutes : s.route.stops.at(-1)!.arrivalMinutes,
          ),
          departure: planClock(stop.departureMinutes),
          calendar: calendar(s),
          startsOn: isoDay(s.startsOn),
          endsOn: isoDay(s.endsOn),
          serviceDay: routeDay(s),
          notices: relevantNotices(
            enrichedNotices,
            routeDay(s),
            s.trainId,
            s.id,
            s.route.stops.map((x) => x.stationId),
            true,
          ),
        });
    }
  return rows.sort(
    (a, b) =>
      a.departure.localeCompare(b.departure) ||
      a.arrival.localeCompare(b.arrival) ||
      a.number.localeCompare(b.number),
  );
}
