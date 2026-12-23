'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Download, Heart, Loader2, MapPin, SearchX } from 'lucide-react';
import { CsvDownload } from '@/components/csv-download';
import { JourneyCard } from '@/components/journey-card';
import { DemoNote } from '@/components/demo-note';
import { WeekStrip } from '@/components/week-strip';
import type { Journey } from '@/lib/routing';
export function SearchResults() {
  const params = useSearchParams(),
    router = useRouter();
  const key = params.toString();
  const [data, setData] = useState<{ journeys: Journey[]; demo: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const from = params.get('from'),
    to = params.get('to'),
    date = params.get('date');
  useEffect(() => {
    if (!from || !to || !date) return;
    const abort = new AbortController();
    setLoading(true);
    setData(null);
    setError('');
    let refreshing = false;
    async function refresh() {
      if (refreshing || abort.signal.aborted) return;
      refreshing = true;
      try {
        const r = await fetch('/api/search?' + key, { signal: abort.signal, cache: 'no-store' });
        const json = await r.json();
        if (!r.ok) throw Error(json.error ?? 'Помилка пошуку');
        if (!abort.signal.aborted) {
          setData(json);
          setError('');
        }
      } catch (e) {
        if (!abort.signal.aborted) setError((e as Error).message);
      } finally {
        refreshing = false;
        if (!abort.signal.aborted) setLoading(false);
      }
    }
    function resume() {
      if (document.visibilityState === 'visible') refresh();
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      abort.abort();
      clearInterval(timer);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [key, from, to, date]);

  function change(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    next.set(name, value);
    router.push('/search?' + next);
  }
  function transfer(value: string) {
    const next = new URLSearchParams(params.toString());
    next.set('maxTransfers', value === 'direct' ? '0' : value === 'one' ? '1' : '2');
    next.set('transferMode', value === 'only' ? 'only' : 'any');
    router.push('/search?' + next);
  }
  const transferValue =
    (params.get('maxTransfers') ?? '0') === '0'
      ? 'direct'
      : params.get('transferMode') === 'only'
        ? 'only'
        : params.get('maxTransfers') === '1'
          ? 'one'
          : 'any';
  const exportUrl = '/api/export?' + key;
  if (!from || !to || !date)
    return (
      <div className="surface text-center p-10 text-muted">
        Оберіть станції та дату, щоб побачити розклад.
      </div>
    );
  return (
    <section aria-live="polite" className="space-y-4">
      <div className="results-toolbar">
        <div className="results-controls">
          <h2>
            {loading
              ? 'Шукаємо рейси…'
              : data
                ? `Знайдено ${data.journeys.length} варіантів`
                : 'Рейси на вибрану дату'}
          </h2>
          <div className="results-filters">
            <label>
              <span className="sr-only">Пересадки</span>
              <select
                aria-label="Пересадки"
                value={transferValue}
                onChange={(e) => transfer(e.target.value)}
              >
                <option value="direct">Без пересадок</option>
                <option value="only">Лише з пересадками</option>
                <option value="one">До 1 пересадки</option>
                <option value="any">Усі варіанти (до 2)</option>
              </select>
            </label>
            {Number(params.get('maxTransfers') ?? 0) > 0 && (
              <label>
                <span className="sr-only">Максимальне очікування</span>
                <select
                  aria-label="Максимальне очікування"
                  value={params.get('maxWaitMinutes') ?? '480'}
                  onChange={(e) => change('maxWaitMinutes', e.target.value)}
                >
                  <option value="60">Очікування до 1 год</option>
                  <option value="180">Очікування до 3 год</option>
                  <option value="360">Очікування до 6 год</option>
                  <option value="480">Очікування до 8 год</option>
                  <option value="720">Очікування до 12 год</option>
                </select>
              </label>
            )}
            <label>
              <span className="sr-only">Сортування рейсів</span>
              <select
                value={params.get('sort') ?? 'earliest'}
                onChange={(e) => change('sort', e.target.value)}
              >
                <option value="earliest">За відправленням</option>
                <option value="fastest">Найшвидші</option>
                <option value="fewest">Менше пересадок</option>
              </select>
            </label>
            {data && data.journeys.length > 0 && (
              <CsvDownload href={exportUrl} label="CSV результатів" />
            )}
          </div>
        </div>
        <WeekStrip />
      </div>
      {loading && (
        <div className="surface p-10 text-center">
          <Loader2 className="animate-spin text-forest mx-auto mb-3" />
          Шукаємо варіанти поїздки...
        </div>
      )}
      {error && <div className="surface p-6 text-danger">{error}</div>}
      {data && (
        <>
          {data.demo && <DemoNote small />}
          {data.journeys.length ? (
            data.journeys.map((j, i) => <JourneyCard key={j.id} journey={j} />)
          ) : (
            <div className="surface p-9 text-center">
              <SearchX size={36} className="mx-auto mb-3 text-sage" />
              <h3 className="text-lg font-extrabold">На цю дату поїздів не знайдено</h3>
              <p className="text-muted text-sm max-w-sm mx-auto mt-2">
                Спробуйте інший час, день або дозвольте пересадки. На сьогодні показуємо лише рейси,
                що ще не вирушили з вашої станції.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
