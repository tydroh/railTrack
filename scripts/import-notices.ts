import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
async function main() {
  const data = JSON.parse(readFileSync('data/official-notices.json', 'utf8'));
  const schedules = await db.schedule.findMany({ include: { train: true } });
  let imported = 0,
    events = 0;
  const unique = new Set<string>();
  for (const result of data.results) {
    for (const n of result.notes ?? []) {
      for (const tid of n.tids) {
        const target = schedules.find((s) => s.id === 'uz-schedule-' + tid);
        if (!target) continue;
        const hash = createHash('sha256')
          .update(tid + '|' + n.description + '|' + n.startsOn + '|' + n.endsOn)
          .digest('hex')
          .slice(0, 28);
        const id = 'uz-notice-' + hash;
        if (unique.has(id)) continue;
        unique.add(id);
        const canceled = n.cancelDays.length > 0;
        const value = {
          title: `${canceled ? 'Скасування рейсу' : 'Офіційна зміна'} №${target.train.number}`,
          description: n.description,
          kind: canceled ? ('CANCEL' as const) : ('SCHEDULE' as const),
          trainId: target.trainId,
          sourceUrl: n.sourceUrl,
          verified: true,
          active: true,
          startsOn: new Date(n.startsOn + 'T00:00:00Z'),
          endsOn: new Date(n.endsOn + 'T00:00:00Z'),
        };
        await db.changeNotice.upsert({ where: { id }, create: { id, ...value }, update: value });
        imported++;
        for (const date of n.cancelDays) {
          const day = new Date(date + 'T00:00:00Z');
          for (const s of schedules.filter(
            (s) => s.trainId === target.trainId && s.startsOn <= day && s.endsOn >= day,
          )) {
            await db.serviceEvent.upsert({
              where: { scheduleId_serviceDay: { scheduleId: s.id, serviceDay: day } },
              create: {
                scheduleId: s.id,
                serviceDay: day,
                canceled: true,
                message: n.description,
                sourceId: s.sourceId,
              },
              update: { canceled: true, message: n.description, sourceId: s.sourceId },
            });
            events++;
          }
        }
      }
    }
  }
  console.log(
    JSON.stringify({
      imported,
      events,
      checkedTrainPages: data.results.length,
      failedPages: data.results.filter((r: any) => r.error).length,
    }),
  );
}
main().finally(() => db.$disconnect());
