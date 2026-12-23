import 'dotenv/config';
import { db } from '../lib/db';
import { lookupServices } from '../lib/service-lookup';
import { tripsForDays } from '../lib/schedules';
async function main() {
  const rows = await lookupServices({ stationIds: ['uz-station-3382'], date: '2026-11-09' });
  for (const number of ['6131', '6132', '6135', '6136']) {
    const r = rows.find((r) => r.number === number);
    if (!r?.canceled || !r.notices?.some((n) => n.description.includes('ремонтними роботами')))
      throw Error('Missing cancellation ' + number);
  }
  const trips = await tripsForDays('2026-11-09', 0, 0);
  if (
    trips.some(
      (t) =>
        ['6131', '6132', '6135', '6136'].includes(t.number) &&
        t.stops.some((s) => s.stationId === 'uz-station-3382'),
    )
  )
    throw Error('Canceled trip in routing');
  const notices = await db.changeNotice.findMany({
    where: { id: { startsWith: 'uz-notice-' } },
    include: { train: true },
  });
  console.log(
    JSON.stringify({
      importedNotices: notices.length,
      affectedTrains: new Set(notices.map((n) => n.trainId)).size,
      stationRows: rows.map((r) => ({
        number: r.number,
        canceled: !!r.canceled,
        notices: r.notices?.length,
      })),
      canceledExcludedFromRouting: true,
    }),
  );
}
main().finally(() => db.$disconnect());
