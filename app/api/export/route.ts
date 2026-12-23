import { upcomingJourneys } from '@/lib/upcoming-journeys';
import { NextRequest, NextResponse } from 'next/server';
import { searchSchema } from '@/lib/validation';
import { tripsForDays } from '@/lib/schedules';
import { calendarJourneys } from '@/lib/calendar-routing';
import { findJourneys } from '@/lib/routing';
import { summaryCsv, stopsCsv } from '@/lib/csv';
import { handleError, jsonError } from '@/lib/http';
export async function GET(req: NextRequest) {
  try {
    const params = searchSchema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
    const journeyId = req.nextUrl.searchParams.get('journeyId'),
      stops = req.nextUrl.searchParams.get('detail') === 'stops';
    const results =
      params.scope === 'all'
        ? await calendarJourneys(params)
        : findJourneys(await tripsForDays(params.date, -1, 1), params, 1000);
    const journeys = journeyId
      ? results.filter((j) => j.id === journeyId)
      : params.scope === 'all'
        ? results
        : upcomingJourneys(results, params.date).slice(0, 35);
    if (journeyId && !journeys.length)
      return jsonError(
        'Цей маршрут більше не знайдено в чинному розкладі. Оновіть результати.',
        404,
      );
    const csv = stops ? stopsCsv(journeys) : summaryCsv(journeys);
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="railtrack-${stops ? 'route' : 'results'}-${params.date}.csv"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
