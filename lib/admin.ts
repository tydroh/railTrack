import type { Prisma } from '@prisma/client';
import { adminTrainSchema } from '@/lib/validation';
import { dayDate, minutesOfClock } from '@/lib/dates';
import { z } from 'zod';
import { InputError } from '@/lib/errors';

type TrainInput = z.infer<typeof adminTrainSchema>;

export function validateStops(input: TrainInput['stops']) {
  let previous = -1,
    previousDistance = -1;
  const seen = new Set<string>();
  return input.map((stop, index) => {
    if (stop.distanceKm != null) {
      if (stop.distanceKm < previousDistance)
        throw new InputError(`Зупинка ${index + 1}: кілометраж іде назад`);
      previousDistance = stop.distanceKm;
    }
    const arrival = stop.arrival ? minutesOfClock(stop.arrival) : null;
    const departure = stop.departure ? minutesOfClock(stop.departure) : null;
    if ((stop.arrival && arrival === null) || (stop.departure && departure === null))
      throw new InputError(
        `Зупинка ${index + 1}: час має формат ГГ:ХХ (допускається 25:10 після опівночі)`,
      );
    if (arrival === null && departure === null)
      throw new InputError(`Зупинка ${index + 1}: потрібно вказати хоча б один час`);
    if (arrival !== null && arrival < previous)
      throw new InputError(`Зупинка ${index + 1}: час іде назад`);
    if (departure !== null && departure < (arrival ?? previous))
      throw new InputError(`Зупинка ${index + 1}: відправлення раніше прибуття`);
    previous = departure ?? arrival!;
    if (seen.has(stop.stationCode))
      throw new InputError(`Станція ${stop.stationCode} зустрічається в маршруті двічі`);
    seen.add(stop.stationCode);
    return {
      stationCode: stop.stationCode,
      arrivalMinutes: arrival,
      departureMinutes: departure,
      distanceKm: stop.distanceKm ?? null,
      sequence: index + 1,
    };
  });
}

export async function saveTrainSchedule(tx: Prisma.TransactionClient, raw: TrainInput) {
  const input = adminTrainSchema.parse(raw);
  const stops = validateStops(input.stops);
  const stations = await tx.station.findMany({
    where: { code: { in: stops.map((s) => s.stationCode) } },
  });
  const stationMap = new Map(stations.map((s) => [s.code, s.id]));
  for (const s of stops)
    if (!stationMap.has(s.stationCode))
      throw new InputError(
        `Невідома станція: ${s.stationCode}. Спочатку додайте її в адмінпанелі.`,
      );
  const candidates = input.trainId
    ? await tx.train.findMany({ where: { id: input.trainId } })
    : await tx.train.findMany({ where: { number: input.number, title: input.title } });
  if (input.trainId && !candidates.length) throw new InputError('Поїзд не знайдено.');
  if (candidates.length > 1) throw new InputError('Номер і назва неоднозначні. Уточніть напрямок.');
  const train = candidates[0]
    ? await tx.train.update({
        where: { id: candidates[0].id },
        data: { number: input.number, title: input.title, type: input.type, active: true },
      })
    : await tx.train.create({
        data: { number: input.number, title: input.title, type: input.type },
      });
  const latest = await tx.schedule.findFirst({
    where: { trainId: train.id },
    orderBy: { version: 'desc' },
    select: { version: true },
  });
  const route = await tx.trainRoute.create({
    data: {
      trainId: train.id,
      name: input.routeName ?? input.title,
      stops: {
        create: stops.map((s) => ({
          sequence: s.sequence,
          stationId: stationMap.get(s.stationCode)!,
          arrivalMinutes: s.arrivalMinutes,
          departureMinutes: s.departureMinutes,
          distanceKm: s.distanceKm,
        })),
      },
    },
  });
  const calendar = await tx.serviceCalendar.create({
    data: {
      name: `${input.number} • версія ${(latest?.version ?? 0) + 1}`,
      weekdays: input.weekdays,
      startsOn: dayDate(input.startsOn),
      endsOn: dayDate(input.endsOn),
    },
  });
  const source = await tx.dataSource.create({
    data: {
      name: input.sourceName,
      kind: input.number.toUpperCase().startsWith('DEMO-') ? 'DEMO' : 'MANUAL',
      url: input.sourceUrl || null,
      verified: false,
      checkedAt: new Date(),
    },
  });
  const schedule = await tx.schedule.create({
    data: {
      trainId: train.id,
      routeId: route.id,
      calendarId: calendar.id,
      sourceId: source.id,
      startsOn: dayDate(input.startsOn),
      endsOn: dayDate(input.endsOn),
      version: (latest?.version ?? 0) + 1,
      status: input.status,
      note: input.note,
    },
  });
  return {
    trainNumber: train.number,
    version: schedule.version,
    status: schedule.status,
    scheduleId: schedule.id,
  };
}
