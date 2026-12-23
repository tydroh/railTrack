'use client';
import { useEffect, useState } from 'react';
import { postJSON } from '@/components/admin/helpers';
import type { RunAction, Schedule } from '@/components/admin/types';

type AdminNotice = {
  id: string;
  title: string;
  description: string;
  kind: string;
  trainId: string | null;
  oldText: string | null;
  newText: string | null;
  sourceUrl: string | null;
  startsOn: string | null;
  endsOn: string | null;
  verified: boolean;
  active: boolean;
  train?: { number: string; title: string } | null;
};
const emptyNotice = {
  id: '',
  title: '',
  description: '',
  kind: 'INFO',
  trainId: '',
  oldText: '',
  newText: '',
  sourceUrl: '',
  startsOn: '',
  endsOn: '',
  verified: false,
};
export function NoticeEditor({
  schedules,
  loading,
  run,
}: {
  schedules: Schedule[];
  loading: boolean;
  run: (fn: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [form, setForm] = useState(emptyNotice),
    [notices, setNotices] = useState<AdminNotice[]>([]),
    [query, setQuery] = useState('');
  async function load() {
    const r = await fetch('/api/admin/changes');
    if (r.ok) setNotices((await r.json()).changes ?? []);
  }
  useEffect(() => {
    void load();
  }, []);
  function field<K extends keyof typeof emptyNotice>(key: K, value: (typeof emptyNotice)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (
      await run(() =>
        postJSON(
          '/api/admin/changes',
          { ...form, trainId: form.trainId || undefined },
          form.id ? 'PATCH' : 'POST',
        ),
      )
    ) {
      setForm(emptyNotice);
      await load();
    }
  }
  const trains = [...new Map(schedules.map((s) => [s.trainId, s.train])).entries()];
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <form onSubmit={submit} className="surface p-5 space-y-4 h-fit">
        <h2 className="text-lg font-extrabold">
          {form.id ? 'Редагувати оголошення' : 'Нове оголошення'}
        </h2>
        <label className="block">
          <span className="small-label">Заголовок</span>
          <input
            className="field"
            required
            minLength={5}
            maxLength={180}
            value={form.title}
            onChange={(e) => field('title', e.target.value)}
          />
        </label>
        <label className="block">
          <span className="small-label">Повний опис</span>
          <textarea
            rows={5}
            className="field"
            required
            minLength={5}
            maxLength={4000}
            value={form.description}
            onChange={(e) => field('description', e.target.value)}
          />
        </label>
        <label className="block">
          <span className="small-label">Конкретний поїзд і напрямок</span>
          <select
            className="field"
            value={form.trainId}
            onChange={(e) => field('trainId', e.target.value)}
          >
            <option value="">Загальне оголошення</option>
            {trains.map(([id, t]) => (
              <option key={id} value={id}>
                №{t.number} · {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="small-label">Тип</span>
          <select
            className="field"
            value={form.kind}
            onChange={(e) => field('kind', e.target.value)}
          >
            <option value="INFO">Інформація</option>
            <option value="SCHEDULE">Зміна розкладу</option>
            <option value="CANCEL">Скасування</option>
            <option value="DELAY">Ручне повідомлення про затримку</option>
          </select>
        </label>
        <div className="grid sm:grid-cols-2 gap-3">
          {(['startsOn', 'endsOn'] as const).map((k) => (
            <label key={k}>
              <span className="small-label">{k === 'startsOn' ? 'Діє з' : 'Діє до'}</span>
              <input
                type="date"
                className="field"
                value={form[k]}
                onChange={(e) => field(k, e.target.value)}
              />
            </label>
          ))}
        </div>
        <label className="block">
          <span className="small-label">Першоджерело</span>
          <input
            type="url"
            className="field"
            value={form.sourceUrl}
            onChange={(e) => field('sourceUrl', e.target.value)}
            placeholder="https://…"
          />
        </label>
        <label className="flex gap-2 text-sm items-center">
          <input
            type="checkbox"
            checked={form.verified}
            onChange={(e) => field('verified', e.target.checked)}
          />{' '}
          Джерело перевірене (потрібен URL)
        </label>
        <div className="flex flex-wrap gap-2">
          <button disabled={loading} className="btn btn-primary">
            {form.id ? 'Зберегти зміни' : 'Додати оголошення'}
          </button>
          {form.id && (
            <button type="button" className="btn btn-light" onClick={() => setForm(emptyNotice)}>
              Скасувати
            </button>
          )}
        </div>
      </form>
      <div className="surface p-5 h-fit">
        <h2 className="font-extrabold mb-3">Оголошення ({notices.length})</h2>
        <input
          className="field mb-4"
          aria-label="Пошук оголошення"
          placeholder="Поїзд, маршрут або текст"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="space-y-3 max-h-[720px] overflow-auto">
          {notices
            .filter((n) =>
              (n.title + ' ' + n.description + ' ' + n.train?.title)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((n) => (
              <article key={n.id} className="rounded-xl border border-line p-3">
                <strong className="text-sm">{n.title}</strong>
                <p className="text-xs text-muted mt-1">
                  {n.train?.title ?? 'Загальне оголошення'} · {n.active ? 'Активне' : 'В архіві'}
                </p>
                <div className="flex gap-4 text-xs mt-3">
                  <button
                    className="text-forest font-bold"
                    onClick={() =>
                      setForm({
                        id: n.id,
                        title: n.title,
                        description: n.description,
                        kind: n.kind,
                        trainId: n.trainId ?? '',
                        oldText: n.oldText ?? '',
                        newText: n.newText ?? '',
                        sourceUrl: n.sourceUrl ?? '',
                        startsOn: n.startsOn?.slice(0, 10) ?? '',
                        endsOn: n.endsOn?.slice(0, 10) ?? '',
                        verified: n.verified,
                      })
                    }
                  >
                    Редагувати
                  </button>
                  <button
                    disabled={loading}
                    className="text-muted"
                    onClick={async () => {
                      if (
                        await run(() =>
                          postJSON('/api/admin/changes', { id: n.id, active: !n.active }, 'PATCH'),
                        )
                      )
                        await load();
                    }}
                  >
                    {n.active ? 'В архів' : 'Відновити'}
                  </button>
                </div>
              </article>
            ))}
        </div>
      </div>
    </div>
  );
}
