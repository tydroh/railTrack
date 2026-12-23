import { it, expect } from 'vitest';
import { groupServiceRows } from '@/lib/service-groups';
import type { ServiceLookupRow } from '@/lib/service-lookup';
const row: ServiceLookupRow = {
  key: '1',
  scheduleId: 's1',
  trainId: 't1',
  number: '6011',
  title: 'A — B',
  stationName: 'Щирець І',
  stationSlug: 'a',
  arrival: '13:40',
  departure: '13:41',
  calendar: 'щоденно',
  startsOn: '2026-11-01',
  endsOn: '2026-12-12',
  serviceDay: '2026-11-10',
};
it('groups one train at two stations without losing either time', () => {
  const groups = groupServiceRows([
    row,
    { ...row, key: '2', stationName: 'Щирець ІІ', arrival: '13:37', departure: '13:38' },
  ]);
  expect(groups).toHaveLength(1);
  expect(groups[0].map((r) => r.arrival)).toEqual(['13:40', '13:37']);
});
it('keeps distinct dates, versions and train directions separate', () => {
  expect(
    groupServiceRows([
      row,
      { ...row, key: '2', serviceDay: '2026-11-11' },
      { ...row, key: '3', scheduleId: 's2' },
      { ...row, key: '4', trainId: 't2', scheduleId: 's3' },
    ]),
  ).toHaveLength(4);
});
