'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { SearchModes } from '@/components/search-modes';
import { SearchForm } from '@/components/search-form';
import { SearchResults } from '@/components/search-results';
import type { SearchQuery } from '@/lib/validation';
export function SearchExperience({
  initial,
  fromName,
  toName,
}: {
  initial: Partial<SearchQuery>;
  fromName: string;
  toName: string;
}) {
  const params = useSearchParams(),
    key = params.toString();
  const searched = !!(initial.from && initial.to && initial.date);
  const [editing, setEditing] = useState(false);
  useEffect(() => setEditing(false), [key]);
  const date =
    initial.date && /^\d{4}-\d{2}-\d{2}$/.test(initial.date)
      ? new Date(initial.date + 'T12:00:00').toLocaleDateString('uk-UA', {
          day: 'numeric',
          month: 'long',
        })
      : '';
  return (
    <div className={searched ? 'results-page' : 'search-entry'}>
      {searched ? (
        <>
          <div className="results-summary">
            <div>
              <h1>
                {fromName || 'Станція відправлення'} <ArrowRight size={17} />{' '}
                {toName || 'Станція прибуття'}
                <span className="results-summary-date">
                  {initial.scope === 'all' ? 'Усі дні за календарями' : date}
                </span>
              </h1>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                aria-expanded={editing}
                aria-controls="edit-search"
              >
                {editing ? 'Згорнути пошук' : 'Редагувати пошук'}
                {editing ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
            <span className="results-context">Приміські поїзди</span>
          </div>
          {editing && (
            <div id="edit-search" className="mb-7">
              <SearchForm key={key} initial={initial} />
            </div>
          )}
          <SearchResults />
        </>
      ) : (
        <>
          <div className="mb-7">
            <div className="eyebrow">Розклад та маршрути</div>
            <h1 className="section-heading mt-2">Знайти свою поїздку</h1>
            <p className="text-muted text-sm mt-2">
              Прямі рейси, пересадки та пошук за часом прибуття.
            </p>
          </div>
          <SearchModes />
          <SearchForm key={key} initial={initial} />
        </>
      )}
    </div>
  );
}
