import {
  enrichNotices,
  deriveScheduleChanges,
  relevantNotices,
  type RouteNotice,
} from '@/lib/route-notices';
import { Prisma, type CalendarException, type ServiceCalendar } from '@prisma/client';
import { db } from '@/lib/db';
import {
  dayDate,
  isoDay,
  shiftDay,
  weekdaysIndex,
  kyivTime,
  localDay,
  MINUTE_MS,
} from '@/lib/dates';

export const scheduleInclude = Prisma.validator<Prisma.ScheduleInclude>()({
  train: true,
  route: { include: { stops: { include: { station: true }, orderBy: { sequence: 'asc' } } } },
  calendar: { include: { exceptions: true } },
  source: true,
  events: true,
});
export type FullSchedule = Prisma.ScheduleGetPayload<{ include: typeof scheduleInclude }>;
export type StopAt = {
  stationId: string;
  stationName: string;
  stationSlug: string;
  code: string;
  sequence: number;
  distanceKm?: number | null;
  arrivalAt: number | null;
  departureAt: number | null;
};
export type Trip = {
  id: string;
  scheduleId: string;
  serviceDay: string;
  trainId: string;
  number: string;
  title: string;
  type: string;
  name: string;
  stops: StopAt[];
  demo: boolean;
  verified: boolean;
  sourceName: string;
  sourceUrl: string | null;
  checkedAt: string | null;
  eventMessage: string | null;
  delayMinutes: number;
  notices?: RouteNotice[];
};

export function operatesOn(
  calendar: ServiceCalendar & { exceptions: CalendarException[] },
  day: string,
): boolean {
  if (day < isoDay(calendar.startsOn) || day > isoDay(calendar.endsOn)) return false;
  const exception = calendar.exceptions.find((x) => isoDay(x.day) === day);
  if (exception) return exception.operates;
  return calendar.weekdays[weekdaysIndex(day)] === '1';
}

export function expandSchedule(schedule: FullSchedule, day: string): Trip | null {
  if (
    day < isoDay(schedule.startsOn) ||
    day > isoDay(schedule.endsOn) ||
    !operatesOn(schedule.calendar, day)
  )
    return null;
  const event = schedule.events.find((item) => isoDay(item.serviceDay) === day);
  if (event?.canceled) return null;
  const delay = event?.delayMinutes ?? 0;
  return {
    id: `${schedule.id}:${day}`,
    scheduleId: schedule.id,
    serviceDay: day,
    trainId: schedule.trainId,
    number: schedule.train.number,
    title: schedule.train.title,
    type: schedule.train.type,
    name: schedule.route.name,
    demo: schedule.source.kind === 'DEMO',
    verified: schedule.source.verified,
    sourceName: schedule.source.name,
    sourceUrl: schedule.source.url,
    checkedAt: schedule.source.checkedAt?.toISOString() ?? null,
    eventMessage: event?.message ?? null,
    delayMinutes: delay,
    stops: schedule.route.stops.map((stop) => ({
      stationId: stop.stationId,
      stationName: stop.station.name,
      stationSlug: stop.station.slug,
      code: stop.station.code,
      sequence: stop.sequence,
      distanceKm: stop.distanceKm,
      arrivalAt:
        stop.arrivalMinutes == null ? null : kyivTime(day, stop.arrivalMinutes) + delay * MINUTE_MS,
      departureAt:
        stop.departureMinutes == null
          ? null
          : kyivTime(day, stop.departureMinutes) + delay * MINUTE_MS,
    })),
  };
}

export async function tripsForDays(
  baseDay: string,
  offsetStart = -1,
  offsetEnd = 1,
): Promise<Trip[]> {
  const days = Array.from({ length: offsetEnd - offsetStart + 1 }, (_, index) =>
    shiftDay(baseDay, index + offsetStart),
  );
  const [schedules, stored] = await Promise.all([db.schedule.findMany({
    where: {
      status: 'PUBLISHED',
      train: { active: true },
      source: { kind: { not: 'DEMO' } },
    },
    include: scheduleInclude,
    orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
  }), db.changeNotice.findMany({
    where: {
      active: true,
      verified: true,
      sourceUrl: { not: null },
      kind: { in: ['SCHEDULE', 'CANCEL', 'INFO'] },
    },
    select: {
      id: true,
      title: true,
      description: true,
      sourceUrl: true,
      trainId: true,
      scheduleId: true,
      stationId: true,
      startsOn: true,
      endsOn: true,
    },
  })]);
  const notices: RouteNotice[] = [
    ...deriveScheduleChanges(schedules),
    ...stored
      .filter((n) => !!n.sourceUrl)
      .map((n) => ({
        ...n,
        sourceUrl: n.sourceUrl!,
        startsOn: n.startsOn ? isoDay(n.startsOn) : null,
        endsOn: n.endsOn ? isoDay(n.endsOn) : null,
      })),
  ];
  const trips: Trip[] = [];
  const enrichedNotices = enrichNotices(notices, schedules);
  for (const day of days) {
    const seenTrain = new Set<string>();
    for (const schedule of schedules) {
      if (seenTrain.has(schedule.trainId)) continue;
      // Once a newer version covers this service day, an exception or cancellation
      // must NOT cause fallback to a superseded older timetable.
      if (day < isoDay(schedule.startsOn) || day > isoDay(schedule.endsOn)) continue;
      seenTrain.add(schedule.trainId);
      const trip = expandSchedule(schedule, day);
      if (trip) {
        trip.notices = relevantNotices(
          enrichedNotices,
          day,
          trip.trainId,
          trip.scheduleId,
          trip.stops.map((s) => s.stationId),
          true,
        );
        trips.push(trip);
      }
    }
  }
  return trips;
}

export type BoardItem = {
  key: string;
  trainId: string;
  number: string;
  title: string;
  destination: string;
  origin: string;
  time: number;
  direction: 'departure' | 'arrival';
  demo: boolean;
  verified: boolean;
  routeName: string;
  delayMinutes: number;
};
export async function stationBoard(stationId: string, day: string): Promise<BoardItem[]> {
  const trips = await tripsForDays(day, -1, 1);
  const items: BoardItem[] = [];
  for (const trip of trips) {
    const idx = trip.stops.findIndex((s) => s.stationId === stationId);
    if (idx < 0) continue;
    const stop = trip.stops[idx];
    for (const direction of ['departure', 'arrival'] as const) {
      const time = direction === 'departure' ? stop.departureAt : stop.arrivalAt;
      if (time === null) continue;
      // Display only services passing the station on the requested local calendar day.
      if (localDay(time) !== day) continue;
      items.push({
        key: `${trip.id}:${direction}`,
        trainId: trip.trainId,
        number: trip.number,
        title: trip.title,
        destination: trip.stops.at(-1)!.stationName,
        origin: trip.stops[0].stationName,
        time,
        direction,
        demo: trip.demo,
        verified: trip.verified,
        routeName: trip.name,
        delayMinutes: trip.delayMinutes,
      });
    }
  }
  return items.sort((a, b) => a.time - b.time);
}
