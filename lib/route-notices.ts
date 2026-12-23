import type { FullSchedule } from '@/lib/schedules';
import { isoDay, shiftDay, formatMinutes } from '@/lib/dates';
export type StationTimeChange = {
  name: string;
  beforeArrival: string;
  beforeDeparture: string;
  arrival: string;
  departure: string;
  kind: 'time' | 'added' | 'removed';
};
export type RouteNotice = {
  kind?: 'SCHEDULE' | 'CANCEL' | 'INFO' | 'DELAY';
  id: string;
  title: string;
  description: string;
  sourceUrl: string;
  trainId?: string | null;
  scheduleId?: string | null;
  stationId?: string | null;
  startsOn: string | null;
  endsOn: string | null;
  routeName?: string;
  routeStations?: string[];
  trainNumber?: string;
  affectedStations?: StationTimeChange[];
  fullRoute?: StationTimeChange[];
  upcoming?: boolean;
};
export function relevantNotices(
  notices: RouteNotice[],
  day: string,
  trainId: string,
  scheduleId: string,
  stationIds: string[],
  includeUpcoming = false,
) {
  return notices
    .filter((n) => {
      const upcoming = !!(
        includeUpcoming &&
        n.startsOn &&
        n.startsOn > day &&
        n.startsOn <= shiftDay(day, 7)
      );
      const dateFits =
        upcoming || ((!n.startsOn || n.startsOn <= day) && (!n.endsOn || n.endsOn >= day));
      const scope = n.scheduleId
        ? n.scheduleId === scheduleId || (upcoming && n.trainId === trainId)
        : n.trainId
          ? n.trainId === trainId
          : n.stationId
            ? stationIds.includes(n.stationId)
            : false;
      return dateFits && scope;
    })
    .map((n) => ({ ...n, upcoming: !!(n.startsOn && n.startsOn > day) }));
}
export function deriveScheduleChanges(schedules: FullSchedule[]): RouteNotice[] {
  const result: RouteNotice[] = [];
  for (const s of schedules) {
    if (s.source.kind !== 'OFFICIAL' || !s.source.verified || !s.source.url) continue;
    const old = schedules
      .filter(
        (p) =>
          p.trainId === s.trainId &&
          p.version < s.version &&
          p.startsOn <= s.startsOn &&
          p.source.kind === 'OFFICIAL' &&
          p.source.verified,
      )
      .sort((a, b) => b.version - a.version)[0];
    if (!old) continue;
    const before = new Map(old.route.stops.map((stop) => [stop.stationId, stop]));
    const changes: string[] = [];
    const affectedStations: StationTimeChange[] = [];
    for (const stop of s.route.stops) {
      const previous = before.get(stop.stationId);
      if (!previous) {
        changes.push(`${stop.station.name}: додана зупинка.`);
        affectedStations.push({
          name: stop.station.name,
          beforeArrival: '—',
          beforeDeparture: '—',
          arrival: formatMinutes(stop.arrivalMinutes),
          departure: formatMinutes(stop.departureMinutes),
          kind: 'added',
        });
      } else if (
        previous.arrivalMinutes !== stop.arrivalMinutes ||
        previous.departureMinutes !== stop.departureMinutes
      ) {
        changes.push(
          `${stop.station.name}: було ${formatMinutes(previous.arrivalMinutes)} / ${formatMinutes(previous.departureMinutes)}, стало ${formatMinutes(stop.arrivalMinutes)} / ${formatMinutes(stop.departureMinutes)} (прибуття / відправлення).`,
        );
        affectedStations.push({
          name: stop.station.name,
          beforeArrival: formatMinutes(previous.arrivalMinutes),
          beforeDeparture: formatMinutes(previous.departureMinutes),
          arrival: formatMinutes(stop.arrivalMinutes),
          departure: formatMinutes(stop.departureMinutes),
          kind: 'time',
        });
      }
    }
    for (const stop of old.route.stops)
      if (!s.route.stops.some((x) => x.stationId === stop.stationId)) {
        changes.push(`${stop.station.name}: зупинка відсутня в новій версії.`);
        affectedStations.push({
          name: stop.station.name,
          beforeArrival: formatMinutes(stop.arrivalMinutes),
          beforeDeparture: formatMinutes(stop.departureMinutes),
          arrival: '—',
          departure: '—',
          kind: 'removed',
        });
      }
    if (old.calendar.weekdays !== s.calendar.weekdays)
      changes.push(`Курсування: було «${old.calendar.name}», стало «${s.calendar.name}».`);
    if (!changes.length) continue;
    const startsOn = isoDay(s.startsOn),
      endsOn = isoDay(s.endsOn);
    const fullRoute: StationTimeChange[] = s.route.stops.map((stop) => {
      const prev = before.get(stop.stationId);
      return {
        name: stop.station.name,
        beforeArrival: formatMinutes(prev?.arrivalMinutes ?? null),
        beforeDeparture: formatMinutes(prev?.departureMinutes ?? null),
        arrival: formatMinutes(stop.arrivalMinutes),
        departure: formatMinutes(stop.departureMinutes),
        kind: prev ? 'time' : 'added',
      };
    });
    result.push({
      kind: 'SCHEDULE',
      id: 'version-' + s.id,
      title:
        old.startsOn.getTime() === s.startsOn.getTime()
          ? `Оновлено версію розкладу №${s.train.number}`
          : `Із ${startsOn.split('-').reverse().join('.')} оновлено розклад №${s.train.number}`,
      description: changes.join('\n'),
      routeName: s.train.title,
      trainNumber: s.train.number,
      affectedStations,
      fullRoute,
      sourceUrl: s.source.url,
      trainId: s.trainId,
      scheduleId: s.id,
      startsOn,
      endsOn,
    });
  }
  return result;
}

export function enrichNotices(notices: RouteNotice[], schedules: FullSchedule[]): RouteNotice[] {
  return notices
    .map((n) => {
      const s =
        schedules.find((s) => s.id === n.scheduleId) ??
        schedules.filter((s) => s.trainId === n.trainId).sort((a, b) => b.version - a.version)[0];
      return {
        ...n,
        routeName: n.routeName ?? s?.train.title,
        routeStations:
          n.routeStations ??
          (s ? [...new Set(s.route.stops.map((x) => x.station.name))] : undefined),
        trainNumber: n.trainNumber ?? s?.train.number,
      };
    })
    .sort((a, b) => Number(a.id.startsWith('version-')) - Number(b.id.startsWith('version-')));
}
