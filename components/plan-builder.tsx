'use client';
import { useState } from 'react';
import { ArrowLeftRight, LoaderCircle, Route, Clock4, Sun, Moon } from 'lucide-react';
import { StationPicker } from '@/components/station-picker';
import { JourneyCard } from '@/components/journey-card';
import type { Journey } from '@/lib/routing';
function today() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
export function PlanBuilder() {
  const [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [date, setDate] = useState(today()),
    [pending, setPending] = useState(false),
    [error, setError] = useState(''),
    [pairs, setPairs] = useState<
      { outbound: Journey; inbound: Journey; totalMinutes: number }[] | null
    >(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to || from === to) {
      setError('Оберіть різні станції.');
      return;
    }
    setError('');
    setPending(true);
    try {
      const query = new URLSearchParams({ from, to, date });
      const r = await fetch('/api/plan?' + query);
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? 'Помилка');
      setPairs(json.options);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="surface p-5 sm:p-7 shadow-soft">
        <div className="grid sm:grid-cols-2 gap-4">
          <StationPicker value={from} onChange={setFrom} label="Звідки" />
          <StationPicker value={to} onChange={setTo} label="Куди" />
        </div>
        <div className="mt-4 grid sm:grid-cols-[minmax(0,300px)] gap-4">
          <label>
            <span className="small-label">Дата</span>
            <input
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary mt-5">
          <Route size={18} />
          {pending ? 'Розраховуємо...' : 'Підібрати подорож'}
        </button>
        {error && (
          <p role="alert" className="text-danger text-sm mt-3">
            {error}
          </p>
        )}
      </form>
      {pairs && (
        <section className="space-y-5">
          <div>
            <h2 className="section-heading !text-[25px]">
              {pairs.length ? `${pairs.length} готових планів` : 'Поїздку не знайдено'}
            </h2>
            <p className="text-sm text-muted mt-1">
              Зворотний поїзд вирушає після вашого прибуття.
            </p>
          </div>
          {pairs.length ? (
            pairs.map((pair, i) => (
              <div
                className="surface p-4 sm:p-6 space-y-4"
                key={`${pair.outbound.id}${pair.inbound.id}`}
              >
                <div className="flex gap-2 items-center font-extrabold">
                  <span className="rounded-full bg-moss text-forest h-8 w-8 flex items-center justify-center text-sm">
                    {i + 1}
                  </span>{' '}
                  Варіант подорожі{' '}
                  <span className="font-normal text-xs text-muted ml-auto">
                    Загалом {Math.floor(pair.totalMinutes / 60)} год {pair.totalMinutes % 60} хв
                  </span>
                </div>
                <div className="grid lg:grid-cols-2 gap-3">
                  <div>
                    <div className="flex gap-2 items-center font-semibold text-sm mb-2">
                      <Sun size={17} className="text-amber" /> Туди
                    </div>
                    <JourneyCard journey={pair.outbound} showActions={false} />
                  </div>
                  <div>
                    <div className="flex gap-2 items-center font-semibold text-sm mb-2">
                      <Moon size={17} className="text-forest" /> Назад
                    </div>
                    <JourneyCard journey={pair.inbound} showActions={false} />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="surface p-7 text-muted text-sm">
              На вибрану дату немає поєднання рейсів туди й назад. Спробуйте інший день.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
