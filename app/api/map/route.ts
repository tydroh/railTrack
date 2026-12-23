import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleError, jsonError } from '@/lib/http';
import { dayDate, isIsoDay, todayKyiv } from '@/lib/dates';
export async function GET(req: NextRequest) {
  try {
    const ids = (req.nextUrl.searchParams.get('ids') ?? '').split(',').filter(Boolean);
    if (ids.length > 3 || ids.some((s) => s.length > 100))
      return jsonError('Забагато маршрутів.', 400);
    const raw = req.nextUrl.searchParams.get('date'),
      day = raw && isIsoDay(raw) ? raw : todayKyiv();
    const stations = await db.station.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
        OR: [
          { code: { startsWith: 'UZ-' } },
          {
            routeStops: {
              some: {
                route: {
                  schedules: {
                    some: {
                      status: 'PUBLISHED',
                      source: { kind: { not: 'DEMO' } },
                      train: { active: true },
                    },
                  },
                },
              },
            },
          },
        ],
      },
      select: { id: true, code: true, name: true, slug: true, latitude: true, longitude: true },
    });
    const schedules =
      req.nextUrl.searchParams.has('station') && !ids.length
        ? []
        : await db.schedule.findMany({
            where: {
              status: 'PUBLISHED',
              train: { active: true },
              source: { kind: { not: 'DEMO' } },
              ...(ids.length
                ? { id: { in: ids } }
                : { startsOn: { lte: dayDate(day) }, endsOn: { gte: dayDate(day) } }),
            },
            orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
            include: {
              train: true,
              route: {
                include: {
                  stops: {
                    include: {
                      station: { select: { name: true, latitude: true, longitude: true } },
                    },
                    orderBy: { sequence: 'asc' },
                  },
                },
              },
            },
          });
    const seen = new Set<string>(),
      routes = [];
    for (const s of schedules) {
      if (!ids.length && seen.has(s.trainId)) continue;
      seen.add(s.trainId);
      routes.push({
        id: s.id,
        number: s.train.number,
        title: s.train.title,
        points: s.route.stops.map((x) => ({
          stationId: x.stationId,
          name: x.station.name,
          sequence: x.sequence,
          latitude: x.station.latitude,
          longitude: x.station.longitude,
        })),
      });
    }
    return NextResponse.json(
      { stations, routes, coordinateSource: 'https://lv.uz.gov.ua/?page_id=24', schematic: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e);
  }
}
