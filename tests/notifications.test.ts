import { describe, it, expect } from 'vitest';
import { noticeMatchesFavorite, noticeFingerprint } from '@/lib/notification-matching';
import type { RouteNotice } from '@/lib/route-notices';
const n: RouteNotice = {
  id: 'n',
  title: 'Change',
  description: 'Real source fixture',
  sourceUrl: 'https://example.invalid',
  trainId: 'train',
  startsOn: '2026-11-09',
  endsOn: null,
};
const f = { id: 'f', originId: 'a', destinationId: 'b', notificationsEnabled: true };
const route = {
  id: 's',
  trainId: 'train',
  route: { stops: [{ stationId: 'a' }, { stationId: 'x' }, { stationId: 'b' }] },
};
describe('saved route change matching', () => {
  it('matches the travel direction and both stops', () => {
    expect(noticeMatchesFavorite(n, f, [route])).toBe(true);
    expect(noticeMatchesFavorite(n, { ...f, originId: 'b', destinationId: 'a' }, [route])).toBe(
      false,
    );
    expect(noticeMatchesFavorite(n, { ...f, destinationId: 'absent' }, [route])).toBe(false);
  });
  it('respects per-route mute', () =>
    expect(noticeMatchesFavorite(n, { ...f, notificationsEnabled: false }, [route])).toBe(false));
  it('does not match another train or unrelated station', () => {
    expect(noticeMatchesFavorite({ ...n, trainId: 'other' }, f, [route])).toBe(false);
    expect(noticeMatchesFavorite({ ...n, stationId: 'other' }, f, [route])).toBe(false);
    expect(noticeMatchesFavorite({ ...n, stationId: 'x' }, f, [route])).toBe(true);
  });
  it('deduplicates identical messages and notices revised content', () => {
    expect(noticeFingerprint(n)).toBe(noticeFingerprint({ ...n }));
    expect(noticeFingerprint({ ...n, description: 'Updated verified announcement' })).not.toBe(
      noticeFingerprint(n),
    );
  });
});
