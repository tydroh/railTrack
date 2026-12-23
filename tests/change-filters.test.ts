import { describe, it, expect } from 'vitest';
import { filterChanges } from '@/lib/change-filters';
import type { RouteNotice } from '@/lib/route-notices';
const notices: RouteNotice[] = [
  {
    id: 'one',
    title: 'Зміна',
    description: 'Оновлено години',
    kind: 'SCHEDULE',
    trainNumber: '6011',
    routeName: 'Львів — Трускавець',
    startsOn: '2026-11-10',
    endsOn: '2026-12-12',
    sourceUrl: 'https://example.invalid',
    affectedStations: [
      {
        name: 'Дрогобич',
        beforeArrival: '15:20',
        beforeDeparture: '15:22',
        arrival: '15:24',
        departure: '15:26',
        kind: 'time',
      },
    ],
  },
  {
    id: 'two',
    title: 'Скасування',
    description: 'Ремонт',
    kind: 'CANCEL',
    trainNumber: '6131',
    routeName: 'Стрий — Самбір',
    routeStations: ['Стрий', 'Болехівці', 'Дрогобич', 'Самбір'],
    startsOn: '2026-11-07',
    endsOn: '2026-11-10',
    sourceUrl: 'https://example.invalid',
  },
];
describe('schedule change filters', () => {
  it('searches route, train and affected stations without case sensitivity', () => {
    expect(filterChanges(notices, { query: 'ДРОГОБИЧ 6011', kind: 'all', date: '' })).toEqual([
      notices[0],
    ]);
    expect(filterChanges(notices, { query: 'Самбір', kind: 'all', date: '' })).toEqual([
      notices[1],
    ]);
    expect(filterChanges(notices, { query: 'Болехівці', kind: 'CANCEL', date: '' })).toEqual([
      notices[1],
    ]);
  });
  it('combines type and inclusive date boundaries', () => {
    expect(filterChanges(notices, { query: '', kind: 'CANCEL', date: '2026-11-10' })).toEqual([
      notices[1],
    ]);
    expect(filterChanges(notices, { query: '', kind: 'CANCEL', date: '2026-11-11' })).toEqual([]);
    expect(filterChanges(notices, { query: '', kind: 'SCHEDULE', date: '2026-11-09' })).toEqual([]);
  });
  it('clearing restores all messages and nonexistent searches return none', () => {
    expect(filterChanges(notices, { query: '', kind: 'all', date: '' })).toEqual(notices);
    expect(filterChanges(notices, { query: 'невідомий напрямок', kind: 'all', date: '' })).toEqual(
      [],
    );
  });
});
