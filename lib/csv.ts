import type { Journey } from '@/lib/routing';
import { localClock, localDay } from '@/lib/dates';
export function csvCell(value: unknown) {
  const raw = value == null ? '' : String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function csvDocument(rows: unknown[][]) {
  return (
    String.fromCharCode(0xfeff) +
    rows.map((row) => row.map(csvCell).join(';')).join(String.fromCharCode(13, 10))
  );
}
export function summaryCsv(journeys: Journey[]) {
  return csvDocument([
    [
      'Дата відправлення',
      'Звідки',
      'Відправлення',
      'Дата прибуття',
      'Куди',
      'Прибуття',
      'Поїзди',
      'Пересадки',
      'Тривалість, хв',
      'Очікування пересадок, хв',
      'Джерела',
      'Демо',
      'Дні курсування',
      'Переходи між вокзалами',
    ],
    ...journeys.map((j) => [
      localDay(j.departureAt),
      j.legs[0].fromName,
      localClock(j.departureAt),
      localDay(j.arrivalAt),
      j.legs.at(-1)!.toName,
      localClock(j.arrivalAt),
      j.legs.map((l) => l.trainNumber).join(' / '),
      j.transferCount,
      j.durationMinutes,
      j.transferWaits.join(' / '),
      [...new Set(j.legs.map((l) => l.sourceUrl ?? l.sourceName))].join(' | '),
      j.demo ? 'Так' : 'Ні',
      j.calendar?.dates.join(' | ') ?? '',
      j.legs
        .filter((l) => l.boardingTransfer)
        .map(
          (l) =>
            `${l.boardingTransfer!.fromName} → ${l.fromName}: пішки орієнтовно ${l.boardingTransfer!.walkMinutes} хв; мінімум на стикування ${l.boardingTransfer!.minimumMinutes} хв`,
        )
        .join(' | '),
    ]),
  ]);
}
export function stopsCsv(journeys: Journey[]) {
  const rows: unknown[][] = [
    [
      'Варіант',
      'Поїзд',
      'Повний маршрут',
      '№ зупинки',
      'Станція',
      'Дата прибуття',
      'Прибуття',
      'Дата відправлення',
      'Відправлення',
      'Стоянка, хв',
      'Ваша ділянка',
      'Джерело',
      'Км від початкової станції',
    ],
  ];
  journeys.forEach((j, ji) =>
    j.legs.forEach((leg, li) => {
      if (leg.boardingTransfer) {
        const w = leg.boardingTransfer;
        rows.push([
          ji + 1,
          'Пішки',
          `${w.fromName} → ${w.toName}`,
          '',
          `${w.fromName} → ${w.toName}`,
          '',
          '',
          '',
          '',
          '',
          `Перехід орієнтовно ${w.walkMinutes} хв; мінімум на стикування ${w.minimumMinutes} хв`,
          'Планувальна оцінка RailTrack UA',
          '',
        ]);
      }
      (leg.fullStops ?? leg.stops).forEach((stop) => {
        const from = leg.fromSequence ?? leg.stops[0].sequence,
          to = leg.toSequence ?? leg.stops.at(-1)!.sequence;
        const role =
          stop.sequence === from
            ? 'Посадка'
            : stop.sequence === to
              ? li === j.legs.length - 1
                ? 'Вихід'
                : 'Пересадка'
              : stop.sequence > from && stop.sequence < to
                ? 'На вашій ділянці'
                : 'Поза вашою ділянкою';
        rows.push([
          ji + 1,
          leg.trainNumber,
          leg.trainTitle,
          stop.sequence,
          stop.stationName,
          stop.arrivalAt === null ? '' : localDay(stop.arrivalAt),
          stop.arrivalAt === null ? '' : localClock(stop.arrivalAt),
          stop.departureAt === null ? '' : localDay(stop.departureAt),
          stop.departureAt === null ? '' : localClock(stop.departureAt),
          stop.arrivalAt !== null && stop.departureAt !== null
            ? Math.round((stop.departureAt - stop.arrivalAt) / 60000)
            : '',
          role,
          leg.sourceUrl ?? leg.sourceName,
          stop.distanceKm ?? '',
        ]);
      });
    }),
  );
  return csvDocument(rows);
}
