import { createHash } from 'node:crypto';
import type { RouteNotice } from '@/lib/route-notices';
export type NotificationFavorite = {
  id: string;
  originId: string;
  destinationId: string;
  notificationsEnabled: boolean;
};
export type NotificationSchedule = {
  id: string;
  trainId: string;
  route: { stops: { stationId: string }[] };
};
export function noticeMatchesFavorite(
  n: RouteNotice,
  f: NotificationFavorite,
  schedules: NotificationSchedule[],
) {
  if (!f.notificationsEnabled) return false;
  if (!n.trainId && !n.scheduleId)
    return !!n.stationId && [f.originId, f.destinationId].includes(n.stationId);
  return schedules.some((s) => {
    if (n.scheduleId ? s.id !== n.scheduleId : s.trainId !== n.trainId) return false;
    const a = s.route.stops.findIndex((x) => x.stationId === f.originId),
      b = s.route.stops.findIndex((x) => x.stationId === f.destinationId);
    return (
      a >= 0 &&
      b > a &&
      (!n.stationId || s.route.stops.slice(a, b + 1).some((x) => x.stationId === n.stationId))
    );
  });
}
export function noticeFingerprint(n: RouteNotice) {
  return createHash('sha256')
    .update(JSON.stringify([n.id, n.title, n.description, n.startsOn, n.endsOn, n.sourceUrl]))
    .digest('hex');
}
