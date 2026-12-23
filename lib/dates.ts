import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';

export const TIMEZONE = 'Europe/Kyiv';
export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;

export function isIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function isoDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}
export function dayDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
export function shiftDay(value: string, offset: number): string {
  const d = dayDate(value);
  d.setUTCDate(d.getUTCDate() + offset);
  return isoDay(d);
}
export function weekdaysIndex(day: string): number {
  const index = dayDate(day).getUTCDay();
  return (index + 6) % 7; // Monday first
}
export function minutesOfClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = +match[1],
    minute = +match[2];
  if (hour > 47 || minute > 59) return null;
  return hour * 60 + minute;
}
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null) return '—';
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
export function kyivTime(day: string, absoluteMinutes: number): number {
  const targetDay = shiftDay(day, Math.floor(absoluteMinutes / 1440));
  const localMins = ((absoluteMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(localMins / 60),
    m = localMins % 60;
  return fromZonedTime(
    `${targetDay}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
    TIMEZONE,
  ).getTime();
}
export function localDay(timestamp: number): string {
  return formatInTimeZone(new Date(timestamp), TIMEZONE, 'yyyy-MM-dd');
}
export function localClock(timestamp: number): string {
  return formatInTimeZone(new Date(timestamp), TIMEZONE, 'HH:mm');
}
export function todayKyiv(): string {
  return localDay(Date.now());
}
export function kyivNowClock(): string {
  return localClock(Date.now());
}
export function formatDateUa(day: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dayDate(day));
}
export function minutesBetween(a: number, b: number): number {
  return Math.round((b - a) / MINUTE_MS);
}
