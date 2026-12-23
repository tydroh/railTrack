import { createHash } from 'node:crypto';
import { isIsoDay } from '@/lib/dates';
export type OfficialStop = {
  stationCode: string;
  name: string;
  region: string;
  arrivalMinutes: number | null;
  departureMinutes: number | null;
  distanceKm?: number | null;
};
export type OfficialTrain = {
  id: string;
  number: string;
  title: string;
  sourceUrl: string;
  startsOn: string;
  endsOn: string;
  calendarText: string;
  stops: OfficialStop[];
};
export type OfficialSnapshot = {
  checkedAt: string;
  directions: { id: string; error?: string }[];
  trains: OfficialTrain[];
  excluded: unknown[];
  coordinates?: { stationCode: string; latitude: number; longitude: number }[];
};
export function calendarMask(text: string) {
  if (text === 'щоденно') return '1111111';
  if (text === 'за вказівкою') return '0000000';
  const except = text.startsWith('крім ');
  if (!except && !text.startsWith('по ')) throw Error('Unsupported official calendar');
  const parts = text
      .slice(except ? 5 : 3)
      .split(',')
      .map((s) => s.trim()),
    days = ['пн.', 'вт.', 'ср.', 'чт.', 'пт.', 'сб.', 'нд.'];
  if (!parts.length || parts.some((s) => !days.includes(s)))
    throw Error('Unsupported calendar days');
  return days.map((d) => ((except ? !parts.includes(d) : parts.includes(d)) ? '1' : '0')).join('');
}
export function validateSnapshot(data: OfficialSnapshot) {
  if (
    !data ||
    !Array.isArray(data.directions) ||
    !data.directions.length ||
    data.directions.some((d) => d.error) ||
    !Array.isArray(data.trains) ||
    !data.trains.length ||
    !Array.isArray(data.excluded) ||
    data.excluded.length ||
    !Number.isFinite(Date.parse(data.checkedAt))
  )
    throw Error('Incomplete official snapshot');
  for (const c of data.coordinates ?? []) {
    if (
      !/^\d+$/.test(c.stationCode) ||
      !Number.isFinite(c.latitude) ||
      !Number.isFinite(c.longitude) ||
      Math.abs(c.latitude) > 90 ||
      Math.abs(c.longitude) > 180
    )
      throw Error('Invalid station coordinates');
  }
  const ids = new Set<string>();
  for (const t of data.trains) {
    if (
      !/^\d+$/.test(t.id) ||
      ids.has(t.id) ||
      !t.number ||
      !isIsoDay(t.startsOn) ||
      !isIsoDay(t.endsOn) ||
      t.startsOn > t.endsOn ||
      !Array.isArray(t.stops) ||
      t.stops.length < 2
    )
      throw Error('Invalid official train');
    ids.add(t.id);
    if (new URL(t.sourceUrl).hostname !== 'swrailway.gov.ua')
      throw Error('Unexpected timetable source');
    calendarMask(t.calendarText);
    let time = -1,
      km = -1;
    const stops = new Set<string>();
    for (const s of t.stops) {
      if (
        !/^\d+$/.test(s.stationCode) ||
        stops.has(JSON.stringify([s.stationCode, s.arrivalMinutes, s.departureMinutes])) ||
        !s.name
      )
        throw Error('Invalid stop identity');
      stops.add(JSON.stringify([s.stationCode, s.arrivalMinutes, s.departureMinutes]));
      if (s.arrivalMinutes === null && s.departureMinutes === null)
        throw Error('Stop without timetable time');
      for (const v of [s.arrivalMinutes, s.departureMinutes])
        if (v !== null) {
          if (!Number.isInteger(v) || v < time || v > 4320)
            throw Error('Invalid timetable chronology');
          time = v;
        }
      if (s.distanceKm != null) {
        if (!Number.isFinite(s.distanceKm) || s.distanceKm < km) throw Error('Invalid kilometrage');
        km = s.distanceKm;
      }
    }
  }
  return data;
}
export function trainIdentity(t: OfficialTrain) {
  return (
    'uz-train-' +
    createHash('sha256')
      .update([t.number, t.stops[0].stationCode, t.stops.at(-1)!.stationCode].join('|'))
      .digest('hex')
      .slice(0, 20)
  );
}
export function timetableFingerprint(t: OfficialTrain) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        t.startsOn,
        t.endsOn,
        calendarMask(t.calendarText),
        t.stops.map((s) => [s.stationCode, s.arrivalMinutes, s.departureMinutes]),
      ]),
    )
    .digest('hex');
}
