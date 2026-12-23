'use client';

import { useId, useState } from 'react';
import type { JourneyLeg } from '@/lib/routing';
import { localClock, localDay } from '@/lib/dates';
import { StopsTable, type StopTableRow } from '@/components/stops-table';
export function TrainTimeline({ leg, lastLeg = true }: { leg: JourneyLeg; lastLeg?: boolean }) {
  const [showFullRoute, setShowFullRoute] = useState(false);
  const tableId = useId();
  const stops = leg.fullStops ?? leg.stops,
    from = leg.fromSequence ?? leg.stops[0].sequence,
    to = leg.toSequence ?? leg.stops.at(-1)!.sequence;
  function clock(value: number | null) {
    if (value === null) return '—';
    const day = localDay(value),
      base = leg.serviceDay ?? localDay(leg.departureAt);
    return (
      localClock(value) +
      (day !== base ? ' (' + day.slice(5).split('-').reverse().join('.') + ')' : '')
    );
  }
  const rows: StopTableRow[] = stops.map((s, i) => {
    const previous = stops[i - 1],
      start = s.sequence === from,
      end = s.sequence === to;
    return {
      key: s.stationId + '-' + s.sequence,
      sequence: s.sequence,
      name: s.stationName,
      slug: s.stationSlug,
      arrival: clock(s.arrivalAt),
      departure: clock(s.departureAt),
      dwell:
        s.arrivalAt !== null && s.departureAt !== null
          ? Math.round((s.departureAt - s.arrivalAt) / 60000)
          : null,
      distanceKm: s.distanceKm ?? null,
      deltaKm:
        i === 0
          ? s.distanceKm === 0
            ? 0
            : null
          : s.distanceKm != null && previous?.distanceKm != null
            ? s.distanceKm - previous.distanceKm
            : null,
      note: start
        ? 'Ваша посадка'
        : end
          ? lastLeg
            ? 'Ви виходите тут'
            : 'Пересадка тут'
          : undefined,
      outside: s.sequence < from || s.sequence > to,
      emphasis: start || end,
    };
  });
  const hasOutsideStops = rows.some((row) => row.outside);

  return (
    <div className="space-y-2">
      <div id={tableId}>
        <StopsTable rows={showFullRoute ? rows : rows.filter((row) => !row.outside)} />
      </div>
      {hasOutsideStops && (
        <button
          type="button"
          className="btn btn-light text-xs"
          aria-expanded={showFullRoute}
          aria-controls={tableId}
          onClick={() => setShowFullRoute((current) => !current)}
        >
          {showFullRoute ? 'Показати лише мою ділянку' : 'Показати всі зупинки поїзда'}
        </button>
      )}
    </div>
  );
}
