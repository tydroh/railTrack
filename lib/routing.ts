import {
  STATION_TRANSFERS,
  minimumConnectionMinutes,
  type WalkingTransfer,
} from '@/lib/station-transfers';
import type { RouteNotice } from '@/lib/route-notices';
import { type Trip, type StopAt } from '@/lib/schedules';
import { kyivTime, MINUTE_MS } from '@/lib/dates';
import type { SearchQuery } from '@/lib/validation';

export type JourneyLeg = {
  boardingTransfer?: WalkingTransfer;
  notices?: RouteNotice[];
  serviceDay?: string;
  delayOrigin?: string;
  delayDestination?: string;
  tripId: string;
  scheduleId: string;
  trainId: string;
  trainNumber: string;
  trainTitle: string;
  regional?: boolean;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  departureAt: number;
  arrivalAt: number;
  stopsCount: number;
  stops: StopAt[];
  fullStops: StopAt[];
  fromSequence: number;
  toSequence: number;
  demo: boolean;
  verified: boolean;
  sourceName: string;
  sourceUrl: string | null;
  checkedAt: string | null;
  delayMinutes: number;
  eventMessage: string | null;
};
export type Journey = {
  calendar?: { dates: string[]; startsOn: string; endsOn: string; exampleDate: string };
  id: string;
  legs: JourneyLeg[];
  departureAt: number;
  arrivalAt: number;
  durationMinutes: number;
  transferCount: number;
  transferWaits: number[];
  demo: boolean;
  verified: boolean;
  warnings: string[];
};
export type SearchResult = {
  journeys: Journey[];
  total: number;
  from: string;
  to: string;
  date: string;
  mode: string;
};

// Older timetable imports defaulted to «Приміський». The UZ timetable uses
// 801–898 for regional services, including paired numbers such as 835/836.
const regionalNumber = /^8(?:0[1-9]|[1-8]\d|9[0-8])$/;

// All possible directed segments of published train runs. A leg is boarding at one stop
// and alighting at any later stop; changing trains at a station creates a transfer.
export function buildSegments(trips: Trip[], direct?: { from: string; to: string }): Map<string, JourneyLeg[]> {
  const segments = new Map<string, JourneyLeg[]>();
  for (const trip of trips) {
    const regional = /регіональн/i.test(trip.type) ||
      trip.number.split('/').every((number) => regionalNumber.test(number.trim()));
    for (let i = 0; i < trip.stops.length - 1; i++) {
      const from = trip.stops[i];
      if (direct && from.stationId !== direct.from) continue;
      if (from.departureAt == null) continue;
      for (let j = i + 1; j < trip.stops.length; j++) {
        const to = trip.stops[j];
        if (direct && to.stationId !== direct.to) continue;
        if (to.arrivalAt == null || to.arrivalAt <= from.departureAt) continue;
        const leg: JourneyLeg = {
          notices: (trip.notices ?? []).filter(
            (n) =>
              !n.stationId || trip.stops.slice(i, j + 1).some((s) => s.stationId === n.stationId),
          ),
          serviceDay: trip.serviceDay,
          delayOrigin: trip.stops[0].stationName,
          delayDestination: trip.stops.at(-1)!.stationName,
          tripId: trip.id,
          scheduleId: trip.scheduleId,
          trainId: trip.trainId,
          trainNumber: trip.number,
          trainTitle: trip.title,
          regional,
          fromId: from.stationId,
          fromName: from.stationName,
          toId: to.stationId,
          toName: to.stationName,
          departureAt: from.departureAt,
          arrivalAt: to.arrivalAt,
          stopsCount: Math.max(0, j - i - 1),
          stops: trip.stops.slice(i, j + 1),
          fullStops: trip.stops,
          fromSequence: from.sequence,
          toSequence: to.sequence,
          demo: trip.demo,
          verified: trip.verified,
          sourceName: trip.sourceName,
          sourceUrl: trip.sourceUrl,
          checkedAt: trip.checkedAt,
          delayMinutes: trip.delayMinutes,
          eventMessage: trip.eventMessage,
        };
        const arr = segments.get(from.stationId) ?? [];
        arr.push(leg);
        segments.set(from.stationId, arr);
      }
    }
  }
  for (const arr of segments.values()) arr.sort((a, b) => a.departureAt - b.departureAt);
  return segments;
}

function endsAtTerminal(leg: JourneyLeg) {
  return leg.toSequence === leg.fullStops.at(-1)?.sequence;
}

export function findJourneys(trips: Trip[], query: SearchQuery, limit = 35): Journey[] {
  const graph = buildSegments(trips, query.maxTransfers === 0 ? query : undefined);
  const threshold = kyivTime(
    query.date,
    Number(query.time.slice(0, 2)) * 60 + Number(query.time.slice(3)),
  );
  const dayStart = kyivTime(query.date, 0);
  const nextDayStart = kyivTime(query.date, 24 * 60);
  const results: Journey[] = [];
  const unique = new Set<string>();
  const MIN_TRANSFER = 8 * MINUTE_MS,
    MAX_WAIT = (query.maxWaitMinutes ?? 480) * MINUTE_MS;
  const MAX_DURATION = 24 * 60 * MINUTE_MS;

  function add(legs: JourneyLeg[]) {
    if (query.transferMode === 'only' && legs.length < 2) return;
    if (legs.length > 1) {
      const first = legs[0],
        through = first.fullStops.find(
          (s) => s.stationId === query.to && s.sequence > first.fromSequence,
        );
      if (through?.arrivalAt != null && through.arrivalAt <= legs.at(-1)!.arrivalAt) return;
    }
    const start = legs[0].departureAt,
      end = legs.at(-1)!.arrivalAt;
    if (query.mode === 'depart' && (start < threshold || start >= nextDayStart)) return;
    if (query.mode === 'arrive' && (end > threshold || end < dayStart)) return;
    if (end - start > MAX_DURATION) return;
    const key = legs.map((x) => `${x.tripId}:${x.fromId}:${x.toId}`).join('|');
    if (unique.has(key)) return;
    unique.add(key);
    const waits = legs
      .slice(1)
      .map((leg, i) => Math.round((leg.departureAt - legs[i].arrivalAt) / MINUTE_MS));
    const warnings: string[] = [];
    if (legs.some((l) => l.boardingTransfer))
      warnings.push(
        'Перехід між вокзалами пішки: час орієнтовний, перевірте шлях і запас на посадку.',
      );
    if (waits.some((w) => w > 180))
      warnings.push('Тривале очікування між поїздами. Перевірте тривалість пересадки в деталях.');
    if (waits.some((w) => w < 12)) warnings.push('Коротка пересадка: перевірте запас часу.');
    if (legs.some((l) => l.demo))
      warnings.push('Демонстраційний розклад, не для реальних поїздок.');
    if (legs.some((l) => !l.verified && !l.demo)) warnings.push('Дані не позначені як перевірені.');
    if (legs.some((l) => l.delayMinutes > 0))
      warnings.push('Враховано внесену затримку; перевірте джерело повідомлення.');
    results.push({
      id: key,
      legs: [...legs],
      departureAt: start,
      arrivalAt: end,
      durationMinutes: Math.round((end - start) / MINUTE_MS),
      transferCount: legs.length - 1,
      transferWaits: waits,
      demo: legs.some((l) => l.demo),
      verified: legs.every((l) => l.verified),
      warnings,
    });
  }
  function visit(stationId: string, legs: JourneyLeg[], visited: Set<string>) {
    if (legs.length > query.maxTransfers) return;
    const last = legs.at(-1);
    const options: { leg: JourneyLeg; walk?: (typeof STATION_TRANSFERS)[number] }[] = (
      graph.get(stationId) ?? []
    ).map((leg) => ({ leg }));
    if (last)
      for (const walk of STATION_TRANSFERS.filter((x) => x.fromId === stationId)) {
        if (visited.has(walk.toId) || walk.toId === query.to) continue;
        for (const leg of graph.get(walk.toId) ?? []) options.push({ leg, walk });
      }
    for (const { leg: base, walk } of options) {
      const option =
        walk && last
          ? { ...base, boardingTransfer: { ...walk, fromName: last.toName, toName: base.fromName } }
          : base;
      if (last) {
        const wait = option.departureAt - last.arrivalAt;
        if (
          wait < minimumConnectionMinutes(last.toId, option.fromId) * MINUTE_MS ||
          wait > MAX_WAIT
        )
          continue;
        if (option.tripId === last.tripId) continue;
      } else {
        if (
          query.mode === 'depart' &&
          (option.departureAt < threshold || option.departureAt >= nextDayStart)
        )
          continue;
        if (
          query.mode === 'arrive' &&
          (option.departureAt < dayStart - MAX_DURATION || option.departureAt > threshold)
        )
          continue;
      }
      // A passenger must alight when the requested destination is first served.
      // Never send them past it to return on another train.
      const traversed = option.stops.slice(1).map((s) => s.stationId);
      if (option.toId !== query.to && traversed.includes(query.to)) continue;
      // A train leaving the previous run's terminal can share its approach tracks.
      const retracesIntermediates = last && endsAtTerminal(last);
      if (
        visited.has(option.toId) ||
        traversed.includes(query.from) ||
        (!retracesIntermediates && traversed.some((id) => visited.has(id))) ||
        new Set(traversed).size !== traversed.length
      )
        continue;
      const start = legs[0]?.departureAt ?? option.departureAt;
      if (option.arrivalAt - start > MAX_DURATION) continue;
      if (query.mode === 'arrive' && option.arrivalAt > threshold) continue;
      const next = [...legs, option];
      if (option.toId === query.to) {
        add(next);
        continue;
      }
      if (next.length <= query.maxTransfers) {
        visit(option.toId, next, new Set([...visited, option.fromId, ...traversed]));
      }
    }
  }
  visit(query.from, [], new Set([query.from]));
  // Prefer fewer transfers when all else is equal. For arrival-by, latest departure first.
  results.sort((a, b) => {
    if (query.sort === 'fewest')
      return a.transferCount - b.transferCount || a.durationMinutes - b.durationMinutes;
    if (query.sort === 'fastest')
      return a.durationMinutes - b.durationMinutes || a.transferCount - b.transferCount;
    return query.mode === 'arrive'
      ? b.departureAt - a.departureAt || a.transferCount - b.transferCount
      : a.departureAt - b.departureAt || a.transferCount - b.transferCount;
  });
  // Remove transfer journeys dominated by a simpler trip leaving no earlier
  // and arriving no later. Faster useful transfers remain available.
  const useful = results.filter(
    (j) =>
      j.transferCount === 0 ||
      !results.some(
        (other) =>
          other.id !== j.id &&
          other.transferCount <= j.transferCount &&
          !(other.transferCount === j.transferCount &&
            j.legs.slice(0, -1).some((leg, index) =>
              endsAtTerminal(leg) &&
              (other.legs[index].toId !== leg.toId ||
                other.legs[index + 1].tripId !== j.legs[index + 1].tripId),
            )) &&
          other.departureAt >= j.departureAt &&
          other.arrivalAt <= j.arrivalAt &&
          (other.transferCount < j.transferCount ||
            other.departureAt > j.departureAt ||
            other.arrivalAt < j.arrivalAt),
      ),
  );
  return useful.slice(0, limit);
}
