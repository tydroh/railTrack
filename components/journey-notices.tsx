'use client';
import { useEffect } from 'react';
import { ChevronDown, Clock3 } from 'lucide-react';
import { useDelays, delayStamp } from '@/components/delay-status';
import { boardingDelayFor, DELAY_URL } from '@/lib/delay-types';
import { localDay } from '@/lib/dates';
import type { Journey } from '@/lib/routing';
export function JourneyNotices({
  journey,
  onVisibilityChange,
}: {
  journey: Journey;
  onVisibilityChange: (visible: boolean) => void;
}) {
  const feed = useDelays();
  const delays = (journey.calendar ? [] : journey.legs)
    .map((leg) => ({
      leg,
      delay: boardingDelayFor(feed, {
        number: leg.trainNumber,
        serviceDay: leg.serviceDay ?? localDay(leg.departureAt),
        departureAt: leg.departureAt,
        origin: leg.delayOrigin ?? leg.fromName,
        destination: leg.delayDestination ?? leg.toName,
        boarding: leg.fromName,
        demo: leg.demo,
      }),
    }))
    .filter((x) => x.delay !== null);
  const visible = delays.length > 0;
  useEffect(() => onVisibilityChange(visible), [visible, onVisibilityChange]);
  if (!visible) return null;
  return (
    <aside className="result-card-status journey-notices" aria-label="Затримки та зміни розкладу">
      {delays.map(({ leg, delay }) => (
        <details className="journey-delay-alert group" key={leg.tripId}>
          <summary className="flex cursor-pointer list-none items-start gap-2 text-xs text-[#9f3726] [&::-webkit-details-marker]:hidden">
            <Clock3 size={15} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">
              <strong>{delay!.title}</strong>
              {delay!.stale && <span className="block text-muted">Дані застарілі</span>}
            </span>
            <ChevronDown size={15} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p>{delay!.detail}</p>
          <a href={DELAY_URL} target="_blank" rel="noopener noreferrer">
            УЗ {feed?.updatedAt ? delayStamp(feed.updatedAt) : ''} ↗
          </a>
        </details>
      ))}
    </aside>
  );
}
