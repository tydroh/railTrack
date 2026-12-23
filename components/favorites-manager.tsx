'use client';
import { notificationChanged } from '@/components/use-notifications';
import { todayKyiv, shiftDay } from '@/lib/dates';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Heart, Plus, Trash2, ArrowUpRight, BellRing } from 'lucide-react';
import { StationPicker } from '@/components/station-picker';
type Favorite = {
  id: string;
  notificationsEnabled: boolean;
  label: string;
  origin: { id: string; name: string };
  destination: { id: string; name: string };
};
function localDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
export function FavoritesManager() {
  const [favorites, setFavorites] = useState<Favorite[]>([]),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [label, setLabel] = useState(''),
    [error, setError] = useState(''),
    [status, setStatus] = useState('');
  async function reload() {
    try {
      const r = await fetch('/api/favorites');
      const data = await r.json();
      if (r.ok) setFavorites(data.favorites ?? []);
      else setError(data.error ?? 'Помилка');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    try {
      const r = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, label }),
      });
      const x = await r.json();
      if (!r.ok) throw new Error(x.error);
      setFrom('');
      setTo('');
      setLabel('');
      setStatus('Маршрут збережено. Стеження за змінами увімкнене.');
      await reload();
      notificationChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function remove(id: string) {
    const r = await fetch('/api/favorites?id=' + encodeURIComponent(id), { method: 'DELETE' });
    if (r.ok) {
      await reload();
      notificationChanged();
    } else setError('Не вдалося видалити маршрут.');
  }
  async function toggle(f: Favorite) {
    const r = await fetch('/api/favorites', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: f.id, notificationsEnabled: !f.notificationsEnabled }),
    });
    if (r.ok) {
      await reload();
      notificationChanged();
    } else setError('Не вдалося змінити стеження.');
  }
  function searchLink(f: Favorite, day: string) {
    return (
      '/search?' +
      new URLSearchParams({ from: f.origin.id, to: f.destination.id, date: day, time: '00:00' })
    );
  }
  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-5">
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold mb-4">Мої напрямки ({favorites.length})</h2>
        {favorites.map((f) => (
          <div key={f.id} className="surface p-4 flex flex-wrap items-center gap-3">
            <div className="bg-moss text-forest rounded-xl h-10 w-10 flex items-center justify-center shrink-0">
              <Heart size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm">
                {f.label || `${f.origin.name} — ${f.destination.name}`}
              </div>
              <div className="text-muted text-xs mt-1">
                {f.origin.name} → {f.destination.name}
              </div>
              <div className="flex flex-wrap gap-3 mt-3 text-xs items-center">
                <Link className="text-forest font-semibold" href={searchLink(f, todayKyiv())}>
                  Сьогодні
                </Link>
                <Link
                  className="text-forest font-semibold"
                  href={searchLink(f, shiftDay(todayKyiv(), 1))}
                >
                  Завтра
                </Link>
                <button
                  type="button"
                  className="favorite-watch"
                  aria-pressed={f.notificationsEnabled}
                  onClick={() => void toggle(f)}
                >
                  <BellRing size={13} />
                  {f.notificationsEnabled ? 'Стежимо за змінами' : 'Стеження вимкнено'}
                </button>
              </div>
            </div>
            <Link
              title="Знайти поїзди"
              className="btn btn-soft !px-3 !py-2.5"
              href={`/search?from=${f.origin.id}&to=${f.destination.id}&date=${localDate()}&time=00%3A00`}
            >
              <ArrowUpRight size={16} />
            </Link>
            <button
              title="Видалити маршрут"
              aria-label="Видалити маршрут"
              onClick={() => void remove(f.id)}
              className="p-2 text-muted hover:text-danger"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {favorites.length === 0 && (
          <div className="surface p-10 text-center">
            <Heart className="text-sage mx-auto" size={30} />
            <h3 className="font-bold mt-4">Поки немає збережених маршрутів</h3>
            <p className="text-sm text-muted mt-2">
              Додайте свій перший напрямок праворуч — і більше не шукайте його щоразу вручну.
            </p>
          </div>
        )}
      </div>
      <form onSubmit={save} className="surface p-5 h-fit space-y-4">
        <h3 className="font-extrabold text-lg">Додати напрямок</h3>
        <StationPicker label="Звідки" value={from} onChange={setFrom} />
        <StationPicker label="Куди" value={to} onChange={setTo} />
        <label className="block">
          <span className="small-label">Назва (необов'язково)</span>
          <input
            className="field"
            placeholder="Дорога до університету"
            maxLength={70}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </label>
        {error && (
          <div role="alert" className="text-sm text-danger">
            {error}
          </div>
        )}
        {status && (
          <div role="status" className="text-sm text-forest">
            {status}
          </div>
        )}
        <button disabled={!from || !to} type="submit" className="btn btn-primary w-full">
          <Plus size={17} /> Зберегти
        </button>
      </form>
    </div>
  );
}
