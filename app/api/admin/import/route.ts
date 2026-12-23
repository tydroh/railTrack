import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { saveTrainSchedule, validateStops } from '@/lib/admin';
import { adminTrainSchema } from '@/lib/validation';
import { handleError, jsonError } from '@/lib/http';

const rowSchema = z.object({
  trainNumber: z.string().min(2),
  title: z.string().min(3),
  routeName: z.string().optional(),
  weekdays: z.string().regex(/^[01]{7}$/),
  validFrom: z.string(),
  validTo: z.string(),
  sequence: z.coerce.number().int().min(1),
  stationCode: z.string().min(2),
  arrival: z.string().optional(),
  departure: z.string().optional(),
});
type Row = z.infer<typeof rowSchema>;
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const body = z
      .object({
        csv: z.string().min(5).max(2_000_000),
        dryRun: z.boolean().default(true),
        publish: z.boolean().default(false),
        sourceName: z.string().min(3).max(120).default('CSV-імпорт'),
        sourceUrl: z.string().optional().default(''),
      })
      .parse(await req.json());
    const parsed = Papa.parse<Record<string, string>>(body.csv.replace(/^\uFEFF/, ''), {
      header: true,
      skipEmptyLines: 'greedy',
    });
    if (parsed.errors.length)
      return jsonError(
        'Помилка структури CSV: ' +
          parsed.errors
            .slice(0, 3)
            .map((x) => x.message)
            .join('; '),
      );
    if (parsed.data.length > 5000) return jsonError('Ліміт імпорту: 5000 рядків за раз.');
    const rows = parsed.data.map((row) => rowSchema.parse(row));
    if (rows.length === 0) return jsonError('CSV-файл не містить рядків.');
    const groups = new Map<string, Row[]>();
    for (const row of rows) {
      const key = `${row.trainNumber}|${row.title}|${row.routeName ?? ''}|${row.validFrom}|${row.validTo}`;
      groups.set(key, [...(groups.get(key) || []), row]);
    }
    const inputs: z.infer<typeof adminTrainSchema>[] = [];
    for (const list of groups.values()) {
      list.sort((a, b) => a.sequence - b.sequence);
      if (new Set(list.map((x) => x.sequence)).size !== list.length)
        throw new Error('Повторні номери зупинок у ' + list[0].trainNumber);
      const first = list[0];
      if (list.some((x) => x.weekdays !== first.weekdays || x.title !== first.title))
        throw new Error('Несумісні дані для ' + first.trainNumber);
      const candidate = adminTrainSchema.parse({
        number: first.trainNumber,
        title: first.title,
        routeName: first.routeName || first.title,
        type: 'Приміський',
        weekdays: first.weekdays,
        startsOn: first.validFrom,
        endsOn: first.validTo,
        status: body.publish ? 'PUBLISHED' : 'DRAFT',
        note: 'Імпорт з CSV',
        sourceName: body.sourceName,
        sourceUrl: body.sourceUrl,
        stops: list.map((row) => ({
          stationCode: row.stationCode,
          arrival: row.arrival || null,
          departure: row.departure || null,
        })),
      });
      validateStops(candidate.stops);
      inputs.push(candidate);
    }
    const stationCodes = [...new Set(rows.map((x) => x.stationCode))];
    const stations = await db.station.findMany({
      where: { code: { in: stationCodes } },
      select: { code: true },
    });
    const known = new Set(stations.map((x) => x.code));
    const missing = stationCodes.filter((x) => !known.has(x));
    if (missing.length)
      return jsonError(`Спочатку додайте невідомі станції: ${missing.join(', ')}`, 400);
    const summary = {
      rows: rows.length,
      trains: inputs.length,
      trainNumbers: inputs.map((x) => x.number),
      status: body.publish ? 'PUBLISHED' : 'DRAFT',
    };
    if (body.dryRun)
      return NextResponse.json({
        dryRun: true,
        summary,
        message: 'Перевірка виконана. Дані не змінені.',
      });
    const results = await db.$transaction(
      async (tx) => {
        const saved = [];
        for (const input of inputs) saved.push(await saveTrainSchedule(tx, input));
        await tx.importLog.create({
          data: {
            filename: 'Вставлений CSV',
            records: rows.length,
            status: 'SUCCESS',
            summary: JSON.stringify(summary),
          },
        });
        return saved;
      },
      { timeout: 60000 },
    );
    return NextResponse.json({ dryRun: false, summary, results });
  } catch (error) {
    return handleError(error);
  }
}
