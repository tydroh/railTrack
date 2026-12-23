import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { handleError, jsonError } from '@/lib/http';
import { z } from 'zod';
export async function GET() {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const schedules = await db.schedule.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        train: true,
        calendar: true,
        source: true,
        route: { include: { stops: { include: { station: true }, orderBy: { sequence: 'asc' } } } },
      },
    });
    return NextResponse.json({ schedules });
  } catch (error) {
    return handleError(error);
  }
}
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const body = z
      .object({ id: z.string(), status: z.enum(['DRAFT', 'PUBLISHED']) })
      .parse(await req.json());
    const schedule = await db.schedule.update({
      where: { id: body.id },
      data: { status: body.status },
    });
    return NextResponse.json({ schedule });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const body = z
      .object({ id: z.string().min(1), version: z.number().int().positive() })
      .parse(await req.json());
    const result = await db.$transaction(async (tx) => {
      const s = await tx.schedule.findUnique({ where: { id: body.id }, include: { source: true } });
      if (!s) return { error: 'Версію вже видалено або її не знайдено.', status: 404 };
      if (s.version !== body.version)
        return { error: 'Версія змінилася. Оновіть список.', status: 409 };
      if (s.status !== 'DRAFT')
        return { error: 'Спочатку зніміть версію з публікації.', status: 409 };
      if (s.source.kind !== 'MANUAL')
        return {
          error:
            'Видаляти можна лише вручну створені чернетки. Офіційні версії зберігаються в історії.',
          status: 409,
        };
      if (await tx.changeNotice.count({ where: { scheduleId: s.id } }))
        return {
          error: 'До версії прив’язано оголошення. Спочатку змініть його прив’язку.',
          status: 409,
        };
      const deleted = await tx.schedule.deleteMany({
        where: { id: s.id, version: body.version, status: 'DRAFT', source: { kind: 'MANUAL' } },
      });
      return deleted.count
        ? { ok: true }
        : { error: 'Версію вже змінено. Оновіть список.', status: 409 };
    });
    if ('error' in result) return jsonError(result.error!, result.status);
    return NextResponse.json({ ok: true, deletedId: body.id });
  } catch (error) {
    return handleError(error);
  }
}
