import { describe, expect, it } from 'vitest';
import { summarizeHistory } from '@/lib/delay-statistics';
import { sameService } from '@/lib/delay-types';
const now = new Date('2026-11-09T12:00:00Z').getTime();
function snapshot(time: string, minutes: number, day = '2026-11-09') {
  return {
    sourceUpdatedAt: new Date(time),
    firstSeenAt: new Date(time),
    records: [
      { number: '6011', origin: 'Львів', destination: 'Трускавець', minutes, serviceDay: day },
    ],
  };
}
describe('historical evidence', () => {
  it('counts one service day once despite many observations', () => {
    const h = summarizeHistory(
      [snapshot('2026-11-09T10:00:00Z', 20), snapshot('2026-11-09T10:05:00Z', 60)],
      new Date(now),
      new Date(now),
      now,
    );
    expect(h.observedDays7).toBe(1);
    expect(h.profiles[0].days).toEqual([{ day: '2026-11-09', maxMinutes: 60 }]);
  });
  it('does not manufacture on-time days from missing records', () => {
    const h = summarizeHistory(
      [{ sourceUpdatedAt: new Date(now), firstSeenAt: new Date(now), records: [] }],
      new Date(now),
      new Date(now),
      now,
    );
    expect(h.profiles).toHaveLength(0);
    expect(h.observedDays7).toBe(1);
  });
  it('does not mix opposite directions', () => {
    expect(
      sameService(
        { number: '6011', origin: 'Трускавець', destination: 'Львів' },
        '6011',
        'Львів-Приміський',
        'Трускавець',
      ),
    ).toBe(false);
    expect(
      sameService(
        { number: '6011', origin: 'Львів', destination: 'Трускавець' },
        '6011',
        'Львів-Приміський',
        'Трускавець',
      ),
    ).toBe(true);
  });
});
