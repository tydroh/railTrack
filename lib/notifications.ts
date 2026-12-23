import { db } from '@/lib/db';
import { getPublicChanges } from '@/lib/public-changes';
import { noticeMatchesFavorite, noticeFingerprint } from '@/lib/notification-matching';
const pending = new Map<string, Promise<void>>();
export async function syncNotifications(userId: string) {
  const existing = pending.get(userId);
  if (existing) return existing;
  const task = (async () => {
    const favorites = await db.favorite.findMany({
      where: { userId, notificationsEnabled: true },
      include: { origin: true, destination: true },
    });
    if (!favorites.length) return;
    const [notices, schedules] = await Promise.all([
      getPublicChanges(),
      db.schedule.findMany({
        where: {
          status: 'PUBLISHED',
          train: { active: true },
          source: { kind: { not: 'DEMO' } },
        },
        select: {
          id: true,
          trainId: true,
          route: {
            select: { stops: { select: { stationId: true }, orderBy: { sequence: 'asc' } } },
          },
        },
      }),
    ]);
    const records = favorites.flatMap((f) =>
      notices
        .filter((n) => noticeMatchesFavorite(n, f, schedules))
        .map((n) => ({
          userId,
          favoriteId: f.id,
          fingerprint: noticeFingerprint(n),
          payload: JSON.parse(
            JSON.stringify({
              notice: n,
              routeLabel: f.label || `${f.origin.name} → ${f.destination.name}`,
              from: f.originId,
              to: f.destinationId,
            }),
          ),
        })),
    );
    if (records.length)
      await db.userNotification.createMany({ data: records, skipDuplicates: true });
  })();
  pending.set(userId, task);
  try {
    await task;
  } finally {
    pending.delete(userId);
  }
}
