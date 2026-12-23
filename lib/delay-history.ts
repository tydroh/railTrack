import { db } from '@/lib/db';
import { summarizeHistory } from '@/lib/delay-statistics';
import type { DelayFeed, DelayHistory } from '@/lib/delay-types';
export async function saveDelayObservation(feed: DelayFeed) {
  const collectedAt = new Date(feed.checkedAt);
  await db.$transaction(async (tx) => {
    await tx.delayPoll.upsert({
      where: { collectedAt },
      create: {
        collectedAt,
        available: feed.available,
        fresh: feed.fresh,
        sourceUpdatedAt: feed.updatedAt ? new Date(feed.updatedAt) : null,
      },
      update: {},
    });
    if (feed.available && feed.updatedAt)
      await tx.delaySnapshot.upsert({
        where: { sourceUpdatedAt: new Date(feed.updatedAt) },
        create: {
          sourceUpdatedAt: new Date(feed.updatedAt),
          firstSeenAt: collectedAt,
          lastSeenAt: collectedAt,
          records: JSON.parse(JSON.stringify(feed.records)),
        },
        update: { lastSeenAt: collectedAt },
      });
  });
}
export async function readDelayHistory(): Promise<DelayHistory> {
  const [snapshots, first, last] = await Promise.all([
    db.delaySnapshot.findMany({
      where: { sourceUpdatedAt: { gte: new Date(Date.now() - 28 * 86400000) } },
      orderBy: { sourceUpdatedAt: 'asc' },
    }),
    db.delayPoll.findFirst({ orderBy: { collectedAt: 'asc' }, select: { collectedAt: true } }),
    db.delayPoll.findFirst({ orderBy: { collectedAt: 'desc' }, select: { collectedAt: true } }),
  ]);
  return summarizeHistory(snapshots, first?.collectedAt ?? null, last?.collectedAt ?? null);
}
