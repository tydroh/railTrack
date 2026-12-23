import { upcomingJourneys } from '@/lib/upcoming-journeys';
import { NextRequest, NextResponse } from 'next/server';
import { searchSchema } from '@/lib/validation';
import { db } from '@/lib/db';
import { calendarJourneys } from '@/lib/calendar-routing';
import { findJourneys } from '@/lib/routing';
import { tripsForDays } from '@/lib/schedules';
import { handleError, jsonError } from '@/lib/http';
export async function GET(req: NextRequest) {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const query = searchSchema.parse(params);
    const exists = await db.station.count({ where: { id: { in: [query.from, query.to] } } });
    if (exists !== 2) return jsonError('Оберіть дві існуючі станції зі списку.', 400);
    const journeys =
      query.scope === 'all'
        ? await calendarJourneys(query)
        : upcomingJourneys(
            findJourneys(await tripsForDays(query.date, -1, 1), query, 1000),
            query.date,
          ).slice(0, 35);
    return NextResponse.json(
      {
        journeys,
        total: journeys.length,
        date: query.date,
        demo: journeys.some((x) => x.demo),
        searchedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return handleError(error);
  }
}
