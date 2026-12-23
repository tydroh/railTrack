'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shiftDay, isIsoDay } from '@/lib/dates';
export function WeekStrip() {
  const params = useSearchParams(),
    router = useRouter(),
    selected = params.get('date');
  if (params.get('scope') === 'all' || !selected || !isIsoDay(selected)) return null;
  function go(day: string) {
    const next = new URLSearchParams(params.toString());
    next.set('date', day);
    router.push('/search?' + next);
  }
  return (
    <nav className="results-dates" aria-label="Дата поїздки">
      <button
        type="button"
        className="results-date-arrow"
        aria-label="Попередній день"
        onClick={() => go(shiftDay(selected, -1))}
      >
        <ChevronLeft size={20} />
      </button>
      <div className="results-dates-scroll">
        {[-1, 0, 1, 2].map((offset) => {
          const day = shiftDay(selected, offset);
          const date = new Date(`${day}T12:00:00`);
          return (
            <button
              key={day}
              type="button"
              className="results-date"
              aria-current={offset === 0 ? 'date' : undefined}
              onClick={() => go(day)}
            >
              <strong>
                <span className="results-date-long">{date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}</span>
                <span className="results-date-short">{day.slice(5).split('-').reverse().join('.')}</span>
              </strong>
              <span>{date.toLocaleDateString('uk-UA', { weekday: 'long' })}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="results-date-arrow"
        aria-label="Наступний день"
        onClick={() => go(shiftDay(selected, 1))}
      >
        <ChevronRight size={20} />
      </button>
    </nav>
  );
}
