import { describe, expect, it } from 'vitest';
import { relevantNotices, type RouteNotice } from '@/lib/route-notices';
const n: RouteNotice = {
  id: 'change',
  title: 'Зміна розкладу',
  description: 'Підтверджена зміна',
  sourceUrl: 'https://lv.uz.gov.ua/?page_id=24',
  trainId: 'train',
  startsOn: '2026-11-10',
  endsOn: '2026-11-12',
};
describe('route-scoped timetable notices', () => {
  it('shows only the applicable train and effective dates', () => {
    expect(relevantNotices([n], '2026-11-10', 'train', 'schedule', ['a'])).toHaveLength(1);
    expect(relevantNotices([n], '2026-11-09', 'train', 'schedule', ['a'])).toHaveLength(0);
    expect(relevantNotices([n], '2026-11-13', 'train', 'schedule', ['a'])).toHaveLength(0);
    expect(relevantNotices([n], '2026-11-10', 'other', 'schedule', ['a'])).toHaveLength(0);
  });
  it('does not show a station notice on another boarding segment', () => {
    const local = { ...n, trainId: null, stationId: 'x' };
    expect(relevantNotices([local], '2026-11-10', 'train', 'schedule', ['a', 'b'])).toHaveLength(0);
    expect(relevantNotices([local], '2026-11-10', 'train', 'schedule', ['x', 'b'])).toHaveLength(1);
  });
});

it('shows the next official version as upcoming on the current version', () => {
  const future = { ...n, scheduleId: 'new-version' };
  const result = relevantNotices([future], '2026-11-09', 'train', 'old-version', ['a'], true);
  expect(result).toHaveLength(1);
  expect(result[0].upcoming).toBe(true);
  expect(relevantNotices([future], '2026-11-09', 'other', 'old-version', ['a'], true)).toHaveLength(
    0,
  );
});
