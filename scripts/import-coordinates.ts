import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../lib/db';
async function main() {
  const d = JSON.parse(readFileSync('data/official-coordinates.json', 'utf8'));
  if (d.errors.length) throw Error('Coordinate import incomplete');
  const rows = d.points.map((s: { id: string; latitude: number; longitude: number }) => ({
    id: s.id,
    lat: s.latitude,
    lon: s.longitude,
  }));
  const count =
    await db.$executeRaw`UPDATE "Station" AS s SET latitude=p.lat,longitude=p.lon FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS p(id text,lat double precision,lon double precision) WHERE s.id=p.id AND s.code LIKE 'UZ-%'`;
  console.log(JSON.stringify({ updated: count, source: d.sourceUrl }));
}
main().finally(() => db.$disconnect());
