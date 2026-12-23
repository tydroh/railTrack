import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../lib/db';
async function main() {
  await db.$executeRawUnsafe(
    'ALTER TABLE "RouteStop" ADD COLUMN IF NOT EXISTS "distanceKm" DOUBLE PRECISION',
  );
  const data = JSON.parse(readFileSync('data/official-distances.json', 'utf8'));
  if (data.results.some((r: { error?: string }) => r.error))
    throw Error('Distance snapshot incomplete');
  const rows = data.results.flatMap(
    (t: { id: string; stops: { stationCode: string; distanceKm: number | null }[] }) =>
      t.stops.map((s, i) => ({
        id: 'uz-stop-' + t.id + '-' + i,
        station: 'uz-station-' + s.stationCode,
        km: s.distanceKm,
      })),
  );
  const count =
    await db.$executeRaw`UPDATE "RouteStop" AS s SET "distanceKm"=p.km FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS p(id text,station text,km double precision) WHERE s.id=p.id AND s."stationId"=p.station`;
  console.log(JSON.stringify({ updated: count, expected: rows.length }));
  if (count !== rows.length) throw Error('Incomplete route stop match');
}
main().finally(() => db.$disconnect());
