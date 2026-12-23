import 'dotenv/config';
import { tripsForDays } from '../lib/schedules';
import { findJourneys } from '../lib/routing';
import { localClock } from '../lib/dates';
import { db } from '../lib/db';
async function main() {
  const found = findJourneys(await tripsForDays('2026-11-10', -1, 1), {
    from: 'uz-station-4054',
    to: 'uz-station-3515',
    date: '2026-11-10',
    time: '00:00',
    mode: 'depart',
    sort: 'earliest',
    maxTransfers: 1,
    maxWaitMinutes: 480,
  });
  const walking = found.filter((j) => j.legs.some((l) => l.boardingTransfer));
  if (!walking.length) throw Error('No real Ternopil walking interchange');
  console.log(
    JSON.stringify(
      walking.map((j) => ({
        trains: j.legs.map((l) => l.trainNumber),
        departure: localClock(j.departureAt),
        arrival: localClock(j.arrivalAt),
        transfers: j.transferCount,
        wait: j.transferWaits,
        walking: j.legs.find((l) => l.boardingTransfer)?.boardingTransfer,
      })),
    ),
  );
}
main().finally(() => db.$disconnect());
