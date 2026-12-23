import { db } from '@/lib/db';
import { scheduleInclude } from '@/lib/schedules';
import { enrichNotices, deriveScheduleChanges, type RouteNotice } from '@/lib/route-notices';
import { todayKyiv, shiftDay, isoDay } from '@/lib/dates';
export async function getPublicChanges(): Promise<RouteNotice[]> {
  const day = todayKyiv(),
    until = shiftDay(day, 7);
  const [schedules, stored] = await Promise.all([
    db.schedule.findMany({
      where: {
        status: 'PUBLISHED',
        train: { active: true },
        source: { kind: { not: 'DEMO' } },
      },
      include: scheduleInclude,
    }),
    db.changeNotice.findMany({
      where: {
        active: true,
        verified: true,
        sourceUrl: { not: null },
        kind: { in: ['SCHEDULE', 'CANCEL', 'INFO'] },
      },
      select: {
        id: true,
        kind: true,
        title: true,
        description: true,
        sourceUrl: true,
        trainId: true,
        scheduleId: true,
        stationId: true,
        startsOn: true,
        endsOn: true,
        station: { select: { name: true } },
        train: {
          select: {
            title: true,
            number: true,
            routes: { select: { stops: { select: { station: { select: { name: true } } } } } },
          },
        },
      },
    }),
  ]);
  return enrichNotices(
    [
      ...deriveScheduleChanges(schedules),
      ...stored
        .filter((n) => !!n.sourceUrl)
        .map((n) => ({
          ...n,
          routeName: n.train?.title,
          routeStations: [
            ...new Set([
              ...(n.train?.routes.flatMap((r) => r.stops.map((s) => s.station.name)) ?? []),
              ...(n.station ? [n.station.name] : []),
            ]),
          ],
          trainNumber: n.train?.number,
          sourceUrl: n.sourceUrl!,
          startsOn: n.startsOn ? isoDay(n.startsOn) : null,
          endsOn: n.endsOn ? isoDay(n.endsOn) : null,
        })),
    ],
    schedules,
  )
    .filter((n) => (!n.startsOn || n.startsOn <= until) && (!n.endsOn || n.endsOn >= day))
    .sort((a, b) => (b.startsOn ?? '').localeCompare(a.startsOn ?? ''));
}
