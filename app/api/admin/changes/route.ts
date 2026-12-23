import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { noticeSchema } from '@/lib/validation';
import { dayDate } from '@/lib/dates';
import { handleError, jsonError } from '@/lib/http';
import { InputError } from '@/lib/errors';
async function values(raw: unknown) {
  const input = noticeSchema.parse(raw);
  if (input.verified && !input.sourceUrl)
    throw new InputError('Для перевіреного оголошення потрібне першоджерело.');
  if (input.startsOn && input.endsOn && input.endsOn < input.startsOn)
    throw new InputError('Кінець дії раніше початку.');
  const candidates = input.trainId
    ? await db.train.findMany({ where: { id: input.trainId } })
    : input.trainNumber
      ? await db.train.findMany({ where: { number: input.trainNumber } })
      : [];
  if (candidates.length > 1) throw new InputError('Оберіть конкретний напрямок поїзда.');
  if ((input.trainId || input.trainNumber) && !candidates.length)
    throw new InputError('Поїзд не знайдено.');
  return {
    title: input.title,
    description: input.description,
    kind: input.kind,
    oldText: input.oldText || null,
    newText: input.newText || null,
    sourceUrl: input.sourceUrl || null,
    verified: input.verified,
    trainId: candidates[0]?.id ?? null,
    startsOn: input.startsOn ? dayDate(input.startsOn) : null,
    endsOn: input.endsOn ? dayDate(input.endsOn) : null,
  };
}
export async function GET() {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    return NextResponse.json(
      {
        changes: await db.changeNotice.findMany({
          orderBy: { publishedAt: 'desc' },
          include: { train: { select: { number: true, title: true } } },
        }),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    return NextResponse.json({
      change: await db.changeNotice.create({ data: await values(await req.json()) }),
    });
  } catch (e) {
    return handleError(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const raw = await req.json(),
      id = z.string().min(1).parse(raw.id);
    const data = typeof raw.active === 'boolean' ? { active: raw.active } : await values(raw);
    return NextResponse.json({ change: await db.changeNotice.update({ where: { id }, data }) });
  } catch (e) {
    return handleError(e);
  }
}
