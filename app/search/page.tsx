import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchExperience } from '@/components/search-experience';
import { db } from '@/lib/db';
import type { SearchQuery } from '@/lib/validation';
export const metadata: Metadata = { title: 'Пошук поїздів' };
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const initial = Object.fromEntries(
    Object.entries(p)
      .filter(
        ([key, value]) =>
          typeof value === 'string' &&
          [
            'from',
            'to',
            'date',
            'time',
            'mode',
            'maxTransfers',
            'maxWaitMinutes',
            'transferMode',
            'scope',
            'sort',
          ].includes(key),
      )
      .map(([key, value]) => [
        key,
        ['maxTransfers', 'maxWaitMinutes'].includes(key) ? Number(value) : value,
      ]),
  ) as Partial<SearchQuery>;
  const ids = [initial.from, initial.to].filter((s): s is string => !!s);
  const stations = ids.length
    ? await db.station
        .findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
        .catch(() => [])
    : [];
  return (
    <div className="container-page pt-7 pb-12">
      <Suspense fallback={<div className="surface p-8 text-muted">Готуємо пошук…</div>}>
        <SearchExperience
          initial={initial}
          fromName={stations.find((s) => s.id === initial.from)?.name ?? ''}
          toName={stations.find((s) => s.id === initial.to)?.name ?? ''}
        />
      </Suspense>
    </div>
  );
}
