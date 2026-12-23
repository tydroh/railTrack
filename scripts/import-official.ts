import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { db } from '../lib/db';
import { scheduleInclude } from '../lib/schedules';
import {
  calendarMask,
  validateSnapshot,
  timetableFingerprint,
  trainIdentity,
  type OfficialTrain,
} from '../lib/timetable-sync-policy';
import { dayDate, isoDay } from '../lib/dates';
class DryRunRollback extends Error {}
const input = process.argv.includes('--input')
  ? process.argv[process.argv.indexOf('--input') + 1]
  : 'data/official-timetable.json';
async function main() {
  const data = validateSnapshot(JSON.parse(readFileSync(input, 'utf8')));
  const stats = {
    created: 0,
    revisions: 0,
    unchanged: 0,
    heldForReview: 0,
    stationsAdded: 0,
    missingRetained: 0,
  };
  try {
    await db.$transaction(
      async (tx) => {
        const lock = await tx.$queryRaw<
          { locked: boolean }[]
        >`SELECT pg_try_advisory_xact_lock(722033411) AS locked`;
        if (!lock[0]?.locked) throw Error('Another timetable import is active');
        const existing = await tx.schedule.findMany({
          where: { source: { kind: 'OFFICIAL' } },
          include: scheduleInclude,
          orderBy: { version: 'desc' },
        });
        const allVersions = await tx.schedule.findMany({
            select: { trainId: true, version: true },
          }),
          manual = await tx.schedule.findMany({
            where: { status: 'PUBLISHED', source: { kind: 'MANUAL' } },
            select: { trainId: true, version: true, startsOn: true, endsOn: true },
          });
        const versions = new Map<string, number>();
        for (const s of allVersions)
          versions.set(s.trainId, Math.max(versions.get(s.trainId) ?? 0, s.version));
        const stationRows = new Map(
          data.trains.flatMap((t) => t.stops.map((s) => [s.stationCode, s] as const)),
        );
        const coordinates = new Map((data.coordinates ?? []).map((c) => [c.stationCode, c]));
        const stations = await tx.station.createMany({
          data: [...stationRows].map(([code, s]) => ({
            id: 'uz-station-' + code,
            code: 'UZ-' + code,
            slug: 'uz-station-' + code,
            name: s.name,
            aliases:
              s.name === 'Львів-Приміський'
                ? 'Львів Львів приміський'
                : s.name.replace(/^з\.п\.\s*/, ''),
            region: s.region,
            latitude: coordinates.get(code)?.latitude ?? null,
            longitude: coordinates.get(code)?.longitude ?? null,
          })),
          skipDuplicates: true,
        });
        stats.stationsAdded = stations.count;
        await tx.train.createMany({
          data: [
            ...new Map(
              data.trains.map((t) => [
                trainIdentity(t),
                {
                  id: trainIdentity(t),
                  number: t.number,
                  title: t.title,
                  operator: 'Львівська залізниця',
                  type: 'Приміський',
                },
              ]),
            ).values(),
          ],
          skipDuplicates: true,
        });
        const sourceIds: string[] = [];
        const distanceRows: {
          routeId: string;
          sequence: number;
          stationId: string;
          km: number | null;
        }[] = [];
        const tids = new Set(data.trains.map((t) => t.id));
        stats.missingRetained = new Set(
          existing
            .filter((s) => {
              try {
                return !tids.has(
                  new URL(s.source.url ?? 'https://invalid.local').searchParams.get('tid') ?? '',
                );
              } catch {
                return false;
              }
            })
            .map((s) => s.trainId),
        ).size;
        for (const t of [...data.trains].sort(
          (a, b) => a.startsOn.localeCompare(b.startsOn) || Number(a.id) - Number(b.id),
        )) {
          const trainId = trainIdentity(t);
          const old = existing.find(
            (s) =>
              s.trainId === trainId &&
              s.source.url &&
              new URL(s.source.url).searchParams.get('tid') === t.id,
          );
          const oldData: OfficialTrain | undefined = old
            ? {
                ...t,
                startsOn: isoDay(old.startsOn),
                endsOn: isoDay(old.endsOn),
                calendarText: old.calendar.name,
                stops: old.route.stops.map((s) => ({
                  stationCode: s.stationId.replace(/^uz-station-/, ''),
                  name: s.station.name,
                  region: s.station.region,
                  arrivalMinutes: s.arrivalMinutes,
                  departureMinutes: s.departureMinutes,
                  distanceKm: s.distanceKm,
                })),
              }
            : undefined;
          const hash = timetableFingerprint(t);
          if (oldData && timetableFingerprint(oldData) === hash) {
            stats.unchanged++;
            sourceIds.push(old!.sourceId);
            for (const [i, s] of t.stops.entries())
              distanceRows.push({
                routeId: old!.routeId,
                sequence: i + 1,
                stationId: 'uz-station-' + s.stationCode,
                km: s.distanceKm ?? null,
              });
            continue;
          }
          const salt = createHash('sha256')
            .update(hash + '|' + data.checkedAt)
            .digest('hex')
            .slice(0, 14);
          const suffix = old ? `${t.id}-r-${salt}` : t.id;
          const routeId = 'uz-route-' + suffix,
            sourceId = 'uz-source-' + suffix,
            calendarId = 'uz-calendar-' + suffix,
            id = 'uz-schedule-' + suffix;
          const version = (versions.get(trainId) ?? 0) + 1;
          versions.set(trainId, version);
          const conflict = manual.some(
            (m) =>
              m.trainId === trainId &&
              m.version > (old?.version ?? 0) &&
              isoDay(m.startsOn) <= t.endsOn &&
              isoDay(m.endsOn) >= t.startsOn,
          );
          const status = t.calendarText === 'за вказівкою' || conflict ? 'DRAFT' : 'PUBLISHED';
          if (conflict) stats.heldForReview++;
          await tx.dataSource.create({
            data: {
              id: sourceId,
              name: 'Львівська залізниця · офіційний розклад',
              url: t.sourceUrl,
              kind: 'OFFICIAL',
              verified: true,
              checkedAt: new Date(data.checkedAt),
            },
          });
          await tx.trainRoute.create({
            data: {
              id: routeId,
              trainId,
              name: t.title,
              stops: {
                create: t.stops.map((s, i) => ({
                  sequence: i + 1,
                  stationId: 'uz-station-' + s.stationCode,
                  arrivalMinutes: s.arrivalMinutes,
                  departureMinutes: s.departureMinutes,
                  distanceKm: s.distanceKm ?? null,
                })),
              },
            },
          });
          const previous = old ?? existing.find((s) => s.trainId === trainId);
          await tx.serviceCalendar.create({
            data: {
              id: calendarId,
              name: t.calendarText,
              weekdays: calendarMask(t.calendarText),
              startsOn: dayDate(t.startsOn),
              endsOn: dayDate(t.endsOn),
              exceptions: {
                create: (previous?.calendar.exceptions ?? [])
                  .filter((e) => isoDay(e.day) >= t.startsOn && isoDay(e.day) <= t.endsOn)
                  .map((e) => ({ day: e.day, operates: e.operates, note: e.note })),
              },
            },
          });
          await tx.schedule.create({
            data: {
              id,
              trainId,
              routeId,
              calendarId,
              sourceId,
              version,
              startsOn: dayDate(t.startsOn),
              endsOn: dayDate(t.endsOn),
              status,
              note: `Офіційний знімок ${data.checkedAt}. ${conflict ? 'Потребує перевірки: є опубліковані ручні правки. ' : ''}Календар: ${t.calendarText}.`,
              events: {
                create: (previous?.events ?? [])
                  .filter(
                    (e) => isoDay(e.serviceDay) >= t.startsOn && isoDay(e.serviceDay) <= t.endsOn,
                  )
                  .map((e) => ({
                    serviceDay: e.serviceDay,
                    canceled: e.canceled,
                    delayMinutes: e.delayMinutes,
                    message: e.message,
                    sourceId: e.sourceId,
                  })),
              },
            },
          });
          if (old) stats.revisions++;
          else stats.created++;
        }
        if (sourceIds.length)
          await tx.dataSource.updateMany({
            where: { id: { in: sourceIds } },
            data: { checkedAt: new Date(data.checkedAt) },
          });
        if (distanceRows.length)
          await tx.$executeRaw`UPDATE "RouteStop" AS s SET "distanceKm"=p.km FROM jsonb_to_recordset(${JSON.stringify(distanceRows)}::jsonb) AS p("routeId" text,sequence integer,"stationId" text,km double precision) WHERE s."routeId"=p."routeId" AND s.sequence=p.sequence AND s."stationId"=p."stationId"`;
        if (data.coordinates?.length) {
          const coords = data.coordinates.map((c) => ({
            id: 'uz-station-' + c.stationCode,
            lat: c.latitude,
            lon: c.longitude,
          }));
          await tx.$executeRaw`UPDATE "Station" AS s SET latitude=p.lat,longitude=p.lon FROM jsonb_to_recordset(${JSON.stringify(coords)}::jsonb) AS p(id text,lat double precision,lon double precision) WHERE s.id=p.id AND (s.latitude IS NULL OR s.longitude IS NULL)`;
        }
        if (process.argv.includes('--dry-run')) throw new DryRunRollback();
      },
      { maxWait: 15000, timeout: 180000 },
    );
  } catch (e) {
    if (!(e instanceof DryRunRollback)) throw e;
  }
  console.log(
    JSON.stringify({
      ...stats,
      dryRun: process.argv.includes('--dry-run'),
      checkedAt: data.checkedAt,
      trains: data.trains.length,
      directions: data.directions.length,
    }),
  );
}
main()
  .catch(() => {
    console.error(
      'Official import rejected; transaction rolled back and previous timetables retained',
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
