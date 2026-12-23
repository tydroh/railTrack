import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isIsoDay, MINUTE_MS, kyivTime } from '@/lib/dates';
import { findJourneys, type Journey } from '@/lib/routing';
import { tripsForDays } from '@/lib/schedules';
import { handleError } from '@/lib/http';

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const input = z
      .object({
        from: z.string().min(1),
        to: z.string().min(1),
        date: z.string().refine(isIsoDay),
        departAfter: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .default('00:00'),
        returnBy: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .default('23:59'),
        stayMinutes: z.coerce.number().int().min(0).max(720).default(0),
      })
      .parse(raw);
    const trips = await tripsForDays(input.date, -1, 2);
    const outbound = findJourneys(
      trips,
      { ...input, time: input.departAfter, mode: 'depart', maxTransfers: 0, sort: 'earliest' },
      60,
    );
    const end = kyivTime(
      input.date,
      Number(input.returnBy.slice(0, 2)) * 60 + Number(input.returnBy.slice(3)),
    );
    const options: { outbound: Journey; inbound: Journey; totalMinutes: number }[] = [];
    const inbound = findJourneys(
      trips,
      {
        from: input.to,
        to: input.from,
        date: input.date,
        time: input.returnBy,
        mode: 'arrive',
        maxTransfers: 0,
        sort: 'earliest',
      },
      70,
    );
    for (const out of outbound) {
      if (out.arrivalAt + input.stayMinutes * MINUTE_MS >= end) continue;
      // Iterate return journeys arriving by the specified time, then filter on required stay.
      for (const back of inbound) {
        if (back.departureAt <= out.arrivalAt + input.stayMinutes * MINUTE_MS) continue;
        if (back.arrivalAt > end) continue;
        options.push({
          outbound: out,
          inbound: back,
          totalMinutes: Math.round((back.arrivalAt - out.departureAt) / MINUTE_MS),
        });
      }
    }
    options.sort(
      (a, b) => a.totalMinutes - b.totalMinutes || a.outbound.departureAt - b.outbound.departureAt,
    );
    const unique = new Set<string>();
    return NextResponse.json({
      options: options
        .filter((x) => {
          const k = `${x.outbound.id}|${x.inbound.id}`;
          if (unique.has(k)) return false;
          unique.add(k);
          return true;
        })
        .slice(0, 12),
      date: input.date,
    });
  } catch (error) {
    return handleError(error);
  }
}
