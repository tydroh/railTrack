import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { stationSchema } from '@/lib/validation';
import { handleError, jsonError } from '@/lib/http';
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const data = stationSchema.parse(await req.json());
    const { id, ...values } = data;
    const station = id
      ? await db.station.update({ where: { id }, data: values })
      : await db.station.create({ data: values });
    return NextResponse.json({ station });
  } catch (error) {
    return handleError(error);
  }
}

export async function GET() {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    return NextResponse.json(
      { stations: await db.station.findMany({ orderBy: { name: 'asc' } }) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e);
  }
}
