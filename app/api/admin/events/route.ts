import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { isIsoDay, dayDate } from '@/lib/dates';
import { handleError, jsonError } from '@/lib/http';
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const data = z
      .object({
        scheduleId: z.string(),
        date: z.string().refine(isIsoDay),
        delayMinutes: z.coerce.number().int().min(0).max(1440),
        canceled: z.boolean(),
        message: z.string().max(300),
      })
      .parse(await req.json());
    const event = await db.serviceEvent.upsert({
      where: {
        scheduleId_serviceDay: { scheduleId: data.scheduleId, serviceDay: dayDate(data.date) },
      },
      update: { delayMinutes: data.delayMinutes, canceled: data.canceled, message: data.message },
      create: {
        scheduleId: data.scheduleId,
        serviceDay: dayDate(data.date),
        delayMinutes: data.delayMinutes,
        canceled: data.canceled,
        message: data.message,
      },
    });
    return NextResponse.json({ event });
  } catch (error) {
    return handleError(error);
  }
}
