import { todayKyiv, localDay } from '@/lib/dates';
export const DELAY_URL = 'https://uz-vezemo.uz.gov.ua/suburban-delayform';
export type DelayStop = {
  name: string;
  minutes: number | null;
  forecast: string;
  planned: string;
  passed: boolean;
};
export type DelayRecord = {
  number: string;
  origin: string;
  destination: string;
  minutes: number;
  forecast: string;
  planned: string;
  status: string;
  serviceDay: string;
  stops?: DelayStop[];
};
export type DelayFeed = {
  available: boolean;
  fresh: boolean;
  checkedAt: string;
  updatedAt: string | null;
  sourceUrl: string;
  records: DelayRecord[];
  message: string;
  history?: DelayHistory;
};
export type DelayHistoryProfile = {
  number: string;
  origin: string;
  destination: string;
  days: { day: string; maxMinutes: number }[];
};
export type DelayHistory = {
  available: boolean;
  startedAt: string | null;
  observedDays: number;
  observedDays7: number;
  snapshots: number;
  lastPollAt: string | null;
  profiles: DelayHistoryProfile[];
};
export function stationKey(value: string) {
  const key = value
    .toLocaleLowerCase('uk-UA')
    .replace(/^з\.?\s*п\.?\s*/, '')
    .replace(/[^а-яіїєґa-z0-9]/g, '');
  return ['львів', 'львівприміський', 'львівголовний', 'львівпас', 'львівпасажирський'].includes(
    key,
  )
    ? 'львів'
    : key;
}
export function numberMatches(a: string, b: string) {
  const tokens = (s: string) =>
    s
      .toLowerCase()
      .split(/[\/\s]+/)
      .filter(Boolean);
  return tokens(a).some((n) => tokens(b).includes(n));
}
export function sameService(
  r: { number: string; origin: string; destination: string },
  number: string,
  origin: string,
  destination: string,
) {
  return (
    numberMatches(r.number, number) &&
    stationKey(r.origin) === stationKey(origin) &&
    stationKey(r.destination) === stationKey(destination)
  );
}
export function delayFor(
  feed: DelayFeed,
  number: string,
  day: string,
  origin: string,
  destination: string,
  demo = false,
) {
  if (demo) return { state: 'unknown', label: 'Демо · оперативних даних немає' };
  // A future service must not inherit today's operational state or outage.
  if (day !== todayKyiv())
    return { state: 'future', label: 'На вибрану дату оперативних даних ще немає' };
  if (!feed.available)
    return { state: 'unknown', label: 'Джерело зараз недоступне. Поточний статус невідомий' };
  const matches = feed.records.filter(
    (r) => r.serviceDay === day && sameService(r, number, origin, destination),
  );
  if (!feed.fresh) {
    const last = matches.length === 1 ? `Останнє повідомлення: +${matches[0].minutes} хв. ` : '';
    return { state: 'unknown', label: last + 'Новішого підтвердження руху немає' };
  }
  if (matches.length !== 1)
    return { state: 'not_reported', label: 'Повідомлення про затримку цього рейсу не знайдено' };
  const r = matches[0];
  return {
    state: r.minutes > 0 ? 'delayed' : 'on_time',
    label:
      r.minutes > 0
        ? `Затримка +${r.minutes} хв · ${r.status}`
        : 'Без затримки · підтверджено джерелом',
  };
}

export type BoardingDelay = { title: string; detail: string; minutes: number; stale?: boolean };
export function boardingDelayFor(
  feed: DelayFeed | null,
  input: {
    number: string;
    serviceDay: string;
    departureAt: number;
    origin: string;
    destination: string;
    boarding: string;
    demo?: boolean;
  },
): BoardingDelay | null {
  if (!feed?.available || input.demo || localDay(input.departureAt) !== todayKyiv()) return null;
  const matches = feed.records.filter(
    (r) =>
      r.serviceDay === input.serviceDay &&
      sameService(r, input.number, input.origin, input.destination),
  );
  if (matches.length !== 1) return null;
  const row = matches[0];
  const stops = (row.stops ?? []).filter((s) => stationKey(s.name) === stationKey(input.boarding));
  if (stops.length > 1) return null;
  const stop = stops[0];
  if (stop?.passed) return null;
  if (!feed.fresh) {
    const minutes = stop?.minutes ?? row.minutes;
    if (minutes <= 0) return null;
    return {
      title: `Останнє повідомлення: +${minutes} хв`,
      detail:
        stop?.minutes != null
          ? `${input.boarding}: УЗ раніше повідомляла про затримку. Дані застаріли, поточний статус не підтверджено.`
          : `Затримка для кінцевого пункту. Дані застаріли; станцію ${input.boarding} і поточний статус не підтверджено.`,
      minutes,
      stale: true,
    };
  }
  if (stop && stop.minutes !== null) {
    if (stop.minutes <= 0) return null;
    return {
      title: `${input.boarding}: затримка +${stop.minutes} хв`,
      detail:
        stop.forecast && stop.forecast !== '—'
          ? `Очікуване прибуття на станцію: ${stop.forecast}`
          : 'Повідомлення УЗ для станції посадки',
      minutes: stop.minutes,
    };
  }
  if (row.minutes <= 0) return null;
  return {
    title: `Поїзд №${input.number} затримується`,
    detail: `УЗ повідомляє +${row.minutes} хв для кінцевого пункту. Затримку на станції ${input.boarding} не уточнено.`,
    minutes: row.minutes,
  };
}
