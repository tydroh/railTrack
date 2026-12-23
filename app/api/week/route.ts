import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { searchSchema } from '@/lib/validation';
import { shiftDay } from '@/lib/dates';
import { tripsForDays } from '@/lib/schedules';
import { findJourneys } from '@/lib/routing';
import { handleError } from '@/lib/http';
export async function GET(req: NextRequest) {
  try {
    const query = searchSchema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
    const trips = await tripsForDays(query.date, -1, 8);
    const dates = Array.from({ length: 7 }, (_, i) => shiftDay(query.date, i));
    const week = dates.map((date) => {
      const journeys = findJourneys(trips, { ...query, date }, 100);
      return {
        date,
        count: journeys.length,
        earliest: journeys[0]?.departureAt ?? null,
        hasDirect: journeys.some((x) => x.transferCount === 0),
        hasDemo: journeys.some((x) => x.demo),
      };
    });
    return NextResponse.json({ week, limited: true });
  } catch (error) {
    return handleError(error);
  }
}
