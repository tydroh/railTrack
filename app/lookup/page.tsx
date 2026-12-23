import type { Metadata } from 'next';
import Link from 'next/link';
import { LookupInput } from '@/components/lookup-input';
import { db } from '@/lib/db';
import { SearchModes } from '@/components/search-modes';
import { ServiceTable } from '@/components/service-table';
import { lookupServices } from '@/lib/service-lookup';
import { locationScore } from '@/lib/location-search';
import { isIsoDay, todayKyiv } from '@/lib/dates';
export const metadata: Metadata = { title: 'Пошук за станцією або номером' };
export const dynamic = 'force-dynamic';
export default async function LookupPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    q?: string;
    date?: string;
    scope?: string;
    stationId?: string;
  }>;
}) {
  const raw = await searchParams,
    mode = raw.mode === 'train' ? 'train' : 'station',
    q = (raw.q ?? '').trim().slice(0, 120),
    date = raw.date && isIsoDay(raw.date) ? raw.date : todayKyiv(),
    allDays = false;
  const stations =
    mode === 'station' && q.length >= 2
      ? await db.station.findMany({
          where: { code: { startsWith: 'UZ-' } },
          select: { id: true, name: true, slug: true, aliases: true, region: true },
        })
      : [];
  const ranked = stations
    .map((s) => ({ station: s, score: locationScore(s, q) }))
    .filter((x) => x.score < 99)
    .sort((a, b) => a.score - b.score || a.station.name.localeCompare(b.station.name, 'uk-UA'))
    .map((x) => x.station);
  const exact = ranked.filter((s) => locationScore(s, q) === 0);
  const matches = raw.stationId
    ? ranked.filter((s) => s.id === raw.stationId)
    : exact.length
      ? exact
      : ranked;
  const valid = mode === 'train' ? /^\d[\d/а-яa-zієїґ-]*$/i.test(q) : q.length >= 2;
  const rows =
    valid && (mode === 'train' || matches.length)
      ? await lookupServices({
          ...(mode === 'train' ? { number: q } : { stationIds: matches.map((s) => s.id) }),
          date: allDays ? null : date,
        })
      : [];
  return (
    <div className="container-page py-9">
      <div className="eyebrow">Приміські розклади</div>
      <h1 className="section-heading mt-2">
        {mode === 'station' ? 'Поїзди у вашому населеному пункті' : 'Знайти поїзд за номером'}
      </h1>
      <p className="text-muted text-sm mt-3 mb-6">
        {mode === 'station'
          ? 'Введіть назву станції або населеного пункту — покажемо всі знайдені рейси й повні маршрути.'
          : 'Введіть номер, наприклад 6131 або 6011. Якщо номер має кілька напрямків, покажемо кожен окремо.'}
      </p>
      <SearchModes active={mode} />
      <form className="surface lookup-form" method="GET">
        <input type="hidden" name="mode" value={mode} />
        <div className="lookup-query">
          <span className="small-label">
            {mode === 'station' ? 'Станція або населений пункт' : 'Номер поїзда'}
          </span>
          <LookupInput
            key={`${mode}-${q}`}
            mode={mode}
            initial={q}
            initialStationId={
              raw.stationId ?? (matches.length === 1 && exact.length === 1 ? matches[0].id : '')
            }
          />
        </div>
        <label>
          <span className="small-label">Дата</span>
          <input className="field" name="date" type="date" defaultValue={date} />
        </label>
        <button className="btn btn-primary" type="submit">
          Знайти
        </button>
      </form>
      {q && (
        <section className="mt-7">
          {!valid ? (
            <p className="surface p-5 text-sm text-muted">
              {mode === 'station'
                ? 'Введіть щонайменше дві літери назви.'
                : 'Введіть номер поїзда цифрами; для складеного номера можна використати /.'}
            </p>
          ) : (
            <>
              {mode === 'station' && (
                <div className="lookup-stations">
                  <strong>
                    {matches.length
                      ? `Знайдені станції: ${matches.length}`
                      : 'Станцій із такою назвою в наявних даних не знайдено'}
                  </strong>
                  <div>
                    {matches.map((s) => (
                      <Link
                        key={s.id}
                        href={`/stations/${s.slug}?date=${date}${allDays ? '&scope=all' : ''}`}
                      >
                        {s.name} ↗
                      </Link>
                    ))}
                  </div>
                  {matches.length > 1 && (
                    <p>
                      Нижче зведено поїзди всіх цих станцій. Належність до населеного пункту
                      враховується лише там, де її вказано в офіційному джерелі.
                    </p>
                  )}
                </div>
              )}
              <ServiceTable rows={rows} showStation={mode === 'station'} allDays={allDays} />
            </>
          )}
        </section>
      )}
      <p className="text-xs text-muted mt-5">
        Дані обмежені доступним імпортом Львівської залізниці.{' '}
        <Link href="/stations" className="text-forest underline">
          Каталог усіх станцій
        </Link>
      </p>
    </div>
  );
}
