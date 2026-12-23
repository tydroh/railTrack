'use client';
import { useEffect, useState } from 'react';
import { RefreshCw, Clock3 } from 'lucide-react';
type Status = {
  state?: string;
  stage?: string;
  lastSuccessAt?: string;
  nextRunAt?: string;
  error?: string;
  result?: {
    created: number;
    revisions: number;
    unchanged: number;
    heldForReview: number;
    trains: number;
    missingRetained: number;
  };
};
const stamp = (s: string) =>
  new Date(s).toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
export function TimetableSyncStatus() {
  const [data, setData] = useState<Status>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function refresh() {
    try {
      const r = await fetch('/api/admin/sync', { cache: 'no-store' });
      if (!r.ok) throw Error('Не вдалося перевірити стан синхронізації.');
      setData(await r.json());
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, []);
  async function start() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/admin/sync', { method: 'POST' });
      if (!r.ok) throw Error('Не вдалося запустити перевірку.');
      setData((d) => ({ ...d, state: 'running', stage: 'fetch' }));
      await new Promise((r) => setTimeout(r, 1000));
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="surface p-5 space-y-3 timetable-sync-status">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="font-bold flex items-center gap-2">
            <RefreshCw size={18} /> Автооновлення розкладів
          </h2>
          <p className="text-xs text-muted mt-2">
            Повний офіційний знімок — кожні 6 годин. Оголошення — кожні 15 хвилин.
          </p>
        </div>
        <button
          className="btn btn-light text-xs"
          onClick={() => void start()}
          disabled={busy || data.state === 'running'}
        >
          {data.state === 'running' ? 'Перевіряємо…' : 'Перевірити зараз'}
        </button>
      </div>
      <div className="text-sm">
        {data.state === 'success'
          ? 'Остання синхронізація успішна'
          : data.state === 'running'
            ? 'Завантаження та перевірка офіційних даних'
            : data.state === 'error'
              ? 'Оновлення відкладене. Працює остання успішна версія.'
              : 'Очікуємо першої перевірки'}
      </div>
      {data.lastSuccessAt && (
        <p className="text-xs text-muted flex gap-2 items-center">
          <Clock3 size={14} /> Успішно: {stamp(data.lastSuccessAt)} (Київ)
          {data.nextRunAt ? ' · Наступна: ' + stamp(data.nextRunAt) : ''}
        </p>
      )}
      {data.result && (
        <p className="text-xs text-muted">
          У джерелі: {data.result.trains}. Нових: {data.result.created}; оновлених версій:{' '}
          {data.result.revisions}; без змін: {data.result.unchanged}.
          {data.result.heldForReview > 0
            ? ' Ручні правки захищено; чернеток для перевірки: ' + data.result.heldForReview + '.'
            : ''}
        </p>
      )}
      {(data.error || error) && (
        <p role="alert" className="text-xs text-danger">
          {error || data.error}
        </p>
      )}
    </section>
  );
}
