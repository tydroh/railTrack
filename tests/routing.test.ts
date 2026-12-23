import { describe, expect, it } from 'vitest';
import { findJourneys } from '@/lib/routing';
import { kyivTime } from '@/lib/dates';
import type { Trip } from '@/lib/schedules';
import type { SearchQuery } from '@/lib/validation';
const D = '2026-11-09';
function trip(
  code: string,
  points: { station: string; arr: number | null; dep: number | null }[],
): Trip {
  return {
    id: code + ':' + D,
    scheduleId: code,
    trainId: code,
    number: code,
    title: code,
    type: 'Приміський',
    name: code,
    serviceDay: D,
    demo: true,
    verified: false,
    sourceName: 'Test',
    sourceUrl: null,
    checkedAt: null,
    eventMessage: null,
    delayMinutes: 0,
    stops: points.map((p, i) => ({
      stationId: p.station,
      stationName: p.station,
      stationSlug: p.station.toLowerCase(),
      code: p.station,
      sequence: i + 1,
      arrivalAt: p.arr === null ? null : kyivTime(D, p.arr),
      departureAt: p.dep === null ? null : kyivTime(D, p.dep),
    })),
  };
}
const trains = [
  trip('D1', [
    { station: 'A', arr: null, dep: 7 * 60 },
    { station: 'B', arr: 7 * 60 + 40, dep: 7 * 60 + 43 },
    { station: 'C', arr: 8 * 60 + 10, dep: null },
  ]),
  trip('D2', [
    { station: 'A', arr: null, dep: 6 * 60 + 30 },
    { station: 'B', arr: 7 * 60 + 20, dep: null },
  ]),
  trip('D3', [
    { station: 'B', arr: null, dep: 7 * 60 + 31 },
    { station: 'C', arr: 8 * 60 + 8, dep: null },
  ]),
  trip('D4', [
    { station: 'A', arr: null, dep: 6 * 60 + 30 },
    { station: 'X', arr: 7 * 60 + 25, dep: null },
  ]),
  trip('D5', [
    { station: 'X', arr: null, dep: 7 * 60 + 28 },
    { station: 'C', arr: 8 * 60 + 5, dep: null },
  ]),
];
const params: SearchQuery = {
  from: 'A',
  to: 'C',
  date: D,
  time: '06:00',
  mode: 'depart',
  maxTransfers: 2,
  sort: 'earliest',
};
describe('пошук маршрутів', () => {
  it('знаходить прямий рейс', () => {
    const results = findJourneys(trains, { ...params, maxTransfers: 0 });
    expect(results).toHaveLength(1);
    expect(results[0].legs[0].trainNumber).toBe('D1');
  });
  it('знаходить пересадку зі зручним інтервалом', () => {
    const results = findJourneys(trains, { ...params, maxTransfers: 1 });
    expect(results.some((x) => x.legs.map((l) => l.trainNumber).join('>') === 'D2>D3')).toBe(true);
    expect(results.some((x) => x.legs.map((l) => l.trainNumber).join('>') === 'D4>D5')).toBe(false);
  });
  it('пошук після 07:30 не повертає поїзди о 06:30', () => {
    const results = findJourneys(trains, { ...params, time: '07:30' });
    expect(results).toHaveLength(0);
  });
  it('пошук прибуття до 08:09 підбирає пересадку', () => {
    const results = findJourneys(trains, { ...params, time: '08:09', mode: 'arrive' });
    expect(results.some((x) => x.arrivalAt === kyivTime(D, 8 * 60 + 8))).toBe(true);
    expect(results.every((x) => x.arrivalAt <= kyivTime(D, 8 * 60 + 9))).toBe(true);
  });
  it('позначає демонстраційні результати', () => {
    expect(findJourneys(trains, params)[0].demo).toBe(true);
  });
});

describe('logical transfer paths', () => {
  it('rejects going past the destination and returning', () => {
    const ts = [
      trip('out', [
        { station: 'A', arr: null, dep: 600 },
        { station: 'B', arr: 620, dep: 621 },
        { station: 'C', arr: 640, dep: null },
      ]),
      trip('back', [
        { station: 'C', arr: null, dep: 660 },
        { station: 'B', arr: 680, dep: null },
      ]),
    ];
    const found = findJourneys(ts, { ...params, from: 'A', to: 'B', time: '00:00' });
    expect(found).toHaveLength(1);
    expect(found[0].transferCount).toBe(0);
    expect(found[0].arrivalAt).toBe(kyivTime(D, 620));
  });
  it('rejects revisiting an intermediate station after a transfer', () => {
    const ts = [
      trip('out', [
        { station: 'A', arr: null, dep: 600 },
        { station: 'X', arr: 610, dep: 611 },
        { station: 'B', arr: 620, dep: 621 },
        { station: 'D', arr: 630, dep: null },
      ]),
      trip('back', [
        { station: 'B', arr: null, dep: 640 },
        { station: 'X', arr: 650, dep: 651 },
        { station: 'C', arr: 670, dep: null },
      ]),
    ];
    const found = findJourneys(ts, { ...params, time: '00:00' });
    expect(found).toHaveLength(1);
    expect(found[0].legs.map((l) => l.fromId + '>' + l.toId)).toEqual(['A>X', 'X>C']);
  });
  it('keeps useful transfers that connect different lines', () => {
    const ts = [
      trip('one', [
        { station: 'A', arr: null, dep: 600 },
        { station: 'X', arr: 610, dep: 611 },
        { station: 'B', arr: 620, dep: null },
      ]),
      trip('two', [
        { station: 'B', arr: null, dep: 635 },
        { station: 'Y', arr: 645, dep: 646 },
        { station: 'C', arr: 660, dep: null },
      ]),
    ];
    const found = findJourneys(ts, { ...params, time: '00:00' });
    expect(found).toHaveLength(1);
    expect(found[0].transferCount).toBe(1);
    expect(found[0].legs[0].stops.map((s) => s.stationId)).toEqual(['A', 'X', 'B']);
    expect(found[0].legs[0].stopsCount).toBe(1);
  });
  it('does not suggest changing trains when staying aboard is better', () => {
    const ts = [
      trip('through', [
        { station: 'A', arr: null, dep: 600 },
        { station: 'B', arr: 620, dep: 621 },
        { station: 'C', arr: 640, dep: null },
      ]),
      trip('slow', [
        { station: 'B', arr: null, dep: 635 },
        { station: 'C', arr: 660, dep: null },
      ]),
    ];
    expect(findJourneys(ts, { ...params, time: '00:00' }).every((j) => j.transferCount === 0)).toBe(
      true,
    );
  });
});

it('finds real connections with a longer configurable wait', () => {
  const ts = [
    trip('one', [
      { station: 'A', arr: null, dep: 600 },
      { station: 'B', arr: 660, dep: null },
    ]),
    trip('two', [
      { station: 'B', arr: null, dep: 900 },
      { station: 'C', arr: 960, dep: null },
    ]),
  ];
  expect(
    findJourneys(ts, { ...params, time: '00:00', maxTransfers: 1, maxWaitMinutes: 480 }),
  ).toHaveLength(1);
  expect(
    findJourneys(ts, { ...params, time: '00:00', maxTransfers: 1, maxWaitMinutes: 180 }),
  ).toHaveLength(0);
});

it('shows legitimate transfer alternatives when explicitly requested', () => {
  const ts = [
    trip('direct', [
      { station: 'A', arr: null, dep: 700 },
      { station: 'C', arr: 760, dep: null },
    ]),
    trip('first', [
      { station: 'A', arr: null, dep: 600 },
      { station: 'B', arr: 650, dep: null },
    ]),
    trip('second', [
      { station: 'B', arr: null, dep: 690 },
      { station: 'C', arr: 780, dep: null },
    ]),
  ];
  const q = { ...params, time: '00:00', maxTransfers: 2 };
  expect(findJourneys(ts, q).every((j) => j.transferCount === 0)).toBe(true);
  const only = findJourneys(ts, { ...q, transferMode: 'only' });
  expect(only).toHaveLength(1);
  expect(only[0].transferCount).toBe(1);
});
it('keeps full train stops beyond the selected alighting point', () => {
  const ts = [
    trip('full', [
      { station: 'A', arr: null, dep: 600 },
      { station: 'B', arr: 620, dep: 621 },
      { station: 'C', arr: 640, dep: null },
    ]),
  ];
  const j = findJourneys(ts, { ...params, to: 'B', time: '00:00', maxTransfers: 0 })[0];
  expect(j.legs[0].stops).toHaveLength(2);
  expect(j.legs[0].fullStops).toHaveLength(3);
  expect(j.legs[0].toSequence).toBe(2);
});
const G = 'uz-station-3740',
  P = 'uz-station-5001';
it('connects the two Lviv terminals by walking as one transfer', () => {
  const ts = [
    trip('in', [
      { station: 'A', arr: null, dep: 600 },
      { station: G, arr: 660, dep: null },
    ]),
    trip('out', [
      { station: P, arr: null, dep: 690 },
      { station: 'C', arr: 780, dep: null },
    ]),
  ];
  const found = findJourneys(ts, { ...params, time: '00:00', maxTransfers: 1 });
  expect(found).toHaveLength(1);
  expect(found[0].transferCount).toBe(1);
  expect(found[0].legs[1].boardingTransfer).toMatchObject({
    fromId: G,
    toId: P,
    walkMinutes: 15,
    minimumMinutes: 25,
  });
  expect(findJourneys(ts, { ...params, time: '00:00', maxTransfers: 0 })).toHaveLength(0);
});
it('requires walking and boarding buffer, in either direction', () => {
  for (const [a, b] of [
    [G, P],
    [P, G],
  ]) {
    const first = trip('in', [
      { station: 'A', arr: null, dep: 600 },
      { station: a, arr: 660, dep: null },
    ]);
    const out = (dep: number) =>
      trip('out', [
        { station: b, arr: null, dep },
        { station: 'C', arr: 780, dep: null },
      ]);
    expect(
      findJourneys([first, out(684)], { ...params, time: '00:00', maxTransfers: 1 }),
    ).toHaveLength(0);
    expect(
      findJourneys([first, out(685)], { ...params, time: '00:00', maxTransfers: 1 }),
    ).toHaveLength(1);
  }
});
it('does not merge unrelated stations or revisit the other terminal', () => {
  const ts = [
    trip('in', [
      { station: 'A', arr: null, dep: 600 },
      { station: P, arr: 630, dep: 631 },
      { station: G, arr: 660, dep: null },
    ]),
    trip('out', [
      { station: P, arr: null, dep: 700 },
      { station: 'C', arr: 780, dep: null },
    ]),
  ];
  const found = findJourneys(ts, { ...params, time: '00:00', maxTransfers: 2 });
  expect(found.every((j) => !j.legs[1]?.boardingTransfer)).toBe(true);
  expect(
    findJourneys(
      [
        trip('a', [
          { station: 'A', arr: null, dep: 600 },
          { station: 'other-main', arr: 660, dep: null },
        ]),
        trip('b', [
          { station: 'other-suburban', arr: null, dep: 700 },
          { station: 'C', arr: 780, dep: null },
        ]),
      ],
      { ...params, time: '00:00', maxTransfers: 2 },
    ),
  ).toHaveLength(0);
});
it('keeps a terminal interchange even when the second train passes an earlier stop', () => {
  const trains = [
    trip('6008', [
      { station: 'A', arr: null, dep: 399 },
      { station: 'X', arr: 425, dep: 435 },
      { station: P, arr: 525, dep: null },
    ]),
    trip('6189/6507', [
      { station: P, arr: null, dep: 810 },
      { station: 'X', arr: 870, dep: 871 },
      { station: 'C', arr: 1294, dep: null },
    ]),
    trip('earlier-arrival', [
      { station: 'X', arr: null, dep: 527 },
      { station: 'C', arr: 756, dep: null },
    ]),
  ];
  const journeys = findJourneys(trains, { ...params, time: '00:00', maxTransfers: 1 });
  expect(journeys.some((journey) => journey.legs[0].toId === P)).toBe(true);
});

it('prefers one walking interchange over a dominated two-train detour', () => {
  const ts = [
    trip('in', [
      { station: 'A', arr: null, dep: 600 },
      { station: G, arr: 660, dep: null },
    ]),
    trip('walk-out', [
      { station: P, arr: null, dep: 720 },
      { station: 'C', arr: 800, dep: null },
    ]),
    trip('detour', [
      { station: G, arr: null, dep: 680 },
      { station: 'X', arr: 700, dep: null },
    ]),
    trip('last', [
      { station: 'X', arr: null, dep: 730 },
      { station: 'C', arr: 800, dep: null },
    ]),
  ];
  const found = findJourneys(ts, { ...params, time: '00:00', maxTransfers: 2 });
  expect(found).toHaveLength(1);
  expect(found[0].transferCount).toBe(1);
});
