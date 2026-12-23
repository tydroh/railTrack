import { StopsTable, type StopTableRow } from '@/components/stops-table';
import { RouteMapSection } from '@/components/route-map-section';
import { ChangeMarker } from '@/components/change-marker';
import { deriveScheduleChanges, relevantNotices } from '@/lib/route-notices';
import { DelayStatus } from '@/components/delay-status';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  TrainFront,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { db } from '@/lib/db';
import { scheduleInclude, operatesOn } from '@/lib/schedules';
import {
  todayKyiv,
  isIsoDay,
  formatMinutes,
  formatDateUa,
  isoDay,
  shiftDay,
  weekdaysIndex,
} from '@/lib/dates';
export const dynamic = 'force-dynamic';
export default async function TrainPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id } = await params;
  const { date: raw } = await searchParams;
  const date = raw && isIsoDay(raw) ? raw : todayKyiv();
  const train = await db.train.findFirst({ where: { id, active: true } });
  if (!train) notFound();
  const schedules = await db.schedule.findMany({
    where: { trainId: id, status: 'PUBLISHED', source: { kind: { not: 'DEMO' } } },
    include: scheduleInclude,
    orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
  });
  const schedule =
    schedules.find(
      (s) => s.status === 'PUBLISHED' && date >= isoDay(s.startsOn) && date <= isoDay(s.endsOn),
    ) ??
    schedules.find((s) => s.status === 'PUBLISHED') ??
    schedules[0];
  if (!schedule)
    return (
      <div className="container-page py-14">
        <h1 className="section-heading">{train.title}</h1>
        <p className="text-muted mt-5">Для цього поїзда розклад ще не опубліковано.</p>
      </div>
    );
  const stored = await db.changeNotice.findMany({
    where: { trainId: id, active: true, verified: true, sourceUrl: { not: null } },
  });
  const notices = relevantNotices(
    [
      ...deriveScheduleChanges(schedules.filter((s) => s.status === 'PUBLISHED')),
      ...stored.map((n) => ({
        ...n,
        sourceUrl: n.sourceUrl!,
        startsOn: n.startsOn ? isoDay(n.startsOn) : null,
        endsOn: n.endsOn ? isoDay(n.endsOn) : null,
      })),
    ],
    date,
    train.id,
    schedule.id,
    schedule.route.stops.map((s) => s.stationId),
    true,
  );
  const covers = date >= isoDay(schedule.startsOn) && date <= isoDay(schedule.endsOn);
  const operates = covers && schedule.status === 'PUBLISHED' && operatesOn(schedule.calendar, date);
  const event = schedule.events.find((e) => isoDay(e.serviceDay) === date);
  const displayClock = (v: number | null) =>
    v === null
      ? '—'
      : formatMinutes(v % 1440) + (v >= 1440 ? ` (+${Math.floor(v / 1440)} дн.)` : '');
  const tableRows: StopTableRow[] = schedule.route.stops.map((s, i) => {
    const prev = schedule.route.stops[i - 1];
    return {
      key: s.id,
      sequence: s.sequence,
      name: s.station.name,
      slug: s.station.slug,
      arrival: displayClock(s.arrivalMinutes),
      departure: displayClock(s.departureMinutes),
      dwell:
        s.arrivalMinutes !== null && s.departureMinutes !== null
          ? s.departureMinutes - s.arrivalMinutes
          : null,
      distanceKm: s.distanceKm,
      deltaKm:
        i === 0
          ? s.distanceKm === 0
            ? 0
            : null
          : s.distanceKm !== null && prev?.distanceKm != null
            ? s.distanceKm - prev.distanceKm
            : null,
      emphasis: i === 0 || i === schedule.route.stops.length - 1,
    };
  });
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = shiftDay(todayKyiv(), i);
    return {
      day,
      works:
        day >= isoDay(schedule.startsOn) &&
        day <= isoDay(schedule.endsOn) &&
        operatesOn(schedule.calendar, day),
    };
  });
  return (
    <div className="container-page pt-10 pb-16">
      <Link
        href="/search"
        className="text-sm text-forest inline-flex items-center gap-2 mb-6 font-bold"
      >
        <ArrowLeft size={16} /> До пошуку
      </Link>
      <div className="flex flex-wrap gap-3 justify-between items-start">
        <div>
          <div className="eyebrow">Картка поїзда</div>
          <h1 className="section-heading mt-2">{train.title}</h1>
          <div className="text-muted mt-2 flex gap-2 items-center">
            <TrainFront size={17} /> Поїзд {train.number} · {train.type}
            <ChangeMarker notices={notices} />
          </div>
        </div>
        <span className={`chip ${schedule.source.kind === 'DEMO' ? 'chip-demo' : ''}`}>
          {schedule.source.kind === 'DEMO'
            ? 'Демонстраційний розклад'
            : schedule.source.verified
              ? 'Перевірене джерело'
              : 'Не перевірено'}
        </span>
      </div>
      <div className="mt-6">
        <RouteMapSection scheduleId={schedule.id} />
      </div>
      <div className="mt-8 space-y-3">
          <DelayStatus
            number={train.number}
            day={date}
            origin={schedule.route.stops[0].station.name}
            destination={schedule.route.stops.at(-1)!.station.name}
            demo={schedule.source.kind === 'DEMO'}
          />
          <p className="text-xs text-muted">
            Час нижче — за розкладом. Затримку кінцевого пункту не застосовуємо до всіх зупинок.
          </p>
          {event && (
            <div
              className={`rounded-xl p-4 text-sm border ${event.canceled ? 'border-red-200 bg-red-50 text-red-700' : 'border-[#ECD9B1] bg-[#FFF8E9] text-[#7C5E29]'}`}
            >
              <strong>
                {event.canceled
                  ? 'Внесено скасування рейсу'
                  : `Внесена затримка: +${event.delayMinutes} хв`}
              </strong>
              <p className="mt-1">
                {event.message ||
                  'Повідомлення внесене адміністратором, без автоматичного підтвердження від УЗ.'}
              </p>
              {event.canceled && (
                <Link
                  href={`/search?from=${schedule.route.stops[0].stationId}&to=${schedule.route.stops.at(-1)!.stationId}&date=${date}&time=00%3A00`}
                  className="font-bold underline mt-2 inline-block"
                >
                  Знайти альтернативний маршрут →
                </Link>
              )}
            </div>
          )}
      </div>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-5">
          <div className="surface train-stops-panel">
            <div className="train-stops-heading">
              <h2>Зупинки маршруту</h2>
              <span>
                Версія {schedule.version} · {tableRows.length} зупинок
              </span>
            </div>
            <StopsTable rows={tableRows} />
          </div>
          <div className="surface p-5">
            <h2 className="font-extrabold text-lg mb-2">Походження даних</h2>
            <p className="text-sm text-muted">{schedule.source.name}</p>
            {schedule.source.url && (
              <a
                href={schedule.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-forest underline break-all text-sm"
              >
                {schedule.source.url}
              </a>
            )}
            <div className="text-xs text-muted mt-3">
              {schedule.source.checkedAt
                ? `Дата перевірки: ${schedule.source.checkedAt.toLocaleDateString('uk-UA')}`
                : 'Дата перевірки не вказана'}{' '}
              · {schedule.note}
            </div>
          </div>
        </div>
        <aside className="space-y-5">
          <div className="surface p-5">
            <h2 className="font-extrabold flex gap-2 items-center mb-2">
              <CalendarDays size={19} className="text-forest" /> Коли курсує
            </h2>
            <div className="text-sm text-muted">
              {formatDateUa(isoDay(schedule.startsOn))} — {formatDateUa(isoDay(schedule.endsOn))}
            </div>
            <div className="grid grid-cols-7 gap-1 mt-4">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((day, i) => (
                <span
                  key={day}
                  className={`text-center py-2 rounded-lg text-xs font-bold ${schedule.calendar.weekdays[i] === '1' ? 'bg-moss text-forest' : 'bg-gray-100 text-gray-400'}`}
                >
                  {day}
                </span>
              ))}
            </div>
            <p className="text-xs text-muted mt-4 mb-2">Наступні 14 днів</p>
            <div className="grid grid-cols-7 gap-1">
              {days.map((d) => (
                <div
                  title={`${d.day}: ${d.works ? 'курсує' : 'не курсує'}`}
                  key={d.day}
                  className={`rounded-lg text-center py-2 text-xs ${d.works ? 'bg-[#EAF0FE] text-forest font-bold' : 'bg-gray-100 text-gray-400'}`}
                >
                  {d.day.slice(-2)}
                </div>
              ))}
            </div>
            <div className="text-xs text-muted mt-4">
              {!covers
                ? 'Немає розкладу, чинного на вибрану дату. Показано іншу опубліковану версію.'
                : operates
                  ? 'Курсує у вибрану дату за опублікованим календарем.'
                  : 'Не курсує у вибрану дату за цим календарем.'}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
