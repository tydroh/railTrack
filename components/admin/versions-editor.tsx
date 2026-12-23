'use client';
import { useState } from 'react';
import { GitCompare, X } from 'lucide-react';
import { formatMinutes } from '@/lib/dates';
import { dateISO, postJSON } from '@/components/admin/helpers';
import type { RunAction, Schedule } from '@/components/admin/types';

export function VersionsEditor({
  schedules,
  loading,
  run,
}: {
  schedules: Schedule[];
  loading: boolean;
  run: (fn: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [first, setFirst] = useState(''),
    [second, setSecond] = useState(''),
    [selected, setSelected] = useState(''),
    [date, setDate] = useState('2026-11-08'),
    [delay, setDelay] = useState('0'),
    [canceled, setCanceled] = useState(false),
    [msg, setMsg] = useState(''),
    [exceptionOp, setExceptionOp] = useState(false);
  const s1 = schedules.find((x) => x.id === first),
    s2 = schedules.find((x) => x.id === second),
    chosen = schedules.find((x) => x.id === selected);
  const scheduleOptions = schedules.map((x) => (
    <option key={x.id} value={x.id}>
      {x.train.number} · v{x.version} · {x.status}
    </option>
  ));
  return (
    <div className="space-y-5">
      <div className="surface p-5">
        <h2 className="text-lg font-extrabold mb-4">Версії та публікація</h2>
        <div className="space-y-2 max-h-72 overflow-auto">
          {schedules.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-lg bg-paper p-3"
            >
              <div>
                <div className="font-bold text-sm">
                  {s.train.number} · версія {s.version}
                </div>
                <div className="text-xs text-muted">
                  {s.train.title} · {dateISO(s.startsOn)} — {dateISO(s.endsOn)}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap justify-end">
                <button
                  disabled={loading || s.source.kind === 'DEMO' || !s.source.url}
                  title={
                    s.source.kind === 'DEMO'
                      ? 'Демонстраційні графіки не можна підтверджувати'
                      : !s.source.url
                        ? 'Для перевірки потрібне першоджерело'
                        : ''
                  }
                  onClick={() =>
                    run(() =>
                      postJSON('/api/admin/sources', {
                        sourceId: s.source.id,
                        verified: !s.source.verified,
                      }),
                    )
                  }
                  className={`text-xs font-bold rounded-lg px-3 py-2 border ${s.source.verified ? 'bg-moss text-forest border-forest' : 'bg-white border-line'}`}
                >
                  {s.source.verified ? '✓ Джерело перевірено' : 'Перевірити джерело'}
                </button>
                <button
                  disabled={loading}
                  onClick={() =>
                    run(() =>
                      postJSON('/api/admin/schedules', {
                        id: s.id,
                        status: s.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                      }),
                    )
                  }
                  className={`text-xs font-bold rounded-lg px-3 py-2 ${s.status === 'PUBLISHED' ? 'bg-moss text-forest' : 'bg-white border border-line'}`}
                >
                  {s.status === 'PUBLISHED' ? 'Зняти з публікації' : 'Опублікувати'}
                </button>
                {s.source.kind === 'MANUAL' && (
                  <button
                    disabled={loading || s.status !== 'DRAFT'}
                    title={
                      s.status === 'PUBLISHED'
                        ? 'Спочатку зніміть з публікації'
                        : 'Видалити цю чернетку'
                    }
                    className="text-xs font-semibold rounded-lg px-3 py-2 border border-red-200 text-danger disabled:opacity-40"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Видалити чернетку №${s.train.number}, версія ${s.version}?\n${s.train.title}\n${dateISO(s.startsOn)} — ${dateISO(s.endsOn)}\nІнші версії та станції залишаться. Цю дію неможливо скасувати.`,
                        )
                      )
                        void run(() =>
                          postJSON(
                            '/api/admin/schedules',
                            { id: s.id, version: s.version },
                            'DELETE',
                          ),
                        );
                    }}
                  >
                    Видалити
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="surface p-5">
        <h2 className="text-lg font-extrabold flex items-center gap-2 mb-3">
          <GitCompare size={20} className="text-forest" /> Порівняння версій
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {[first, second].map((value, i) => (
            <label key={i}>
              <span className="small-label">Версія {i === 0 ? 'до' : 'після'}</span>
              <select
                className="field"
                value={value}
                onChange={(e) => (i === 0 ? setFirst(e.target.value) : setSecond(e.target.value))}
              >
                <option value="">Оберіть</option>
                {scheduleOptions}
              </select>
            </label>
          ))}
        </div>
        {s1 && s2 && (
          <div className="mt-4">
            <p className="text-sm text-muted mb-2">
              Зіставлення зупинок за кодом станції (номер рейсу може відрізнятися).
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-line">
                    <th className="py-2">Станція</th>
                    <th>Було</th>
                    <th>Стало</th>
                    <th>Зміна</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...new Set([
                      ...s1.route.stops.map((s) => s.station.code),
                      ...s2.route.stops.map((s) => s.station.code),
                    ]),
                  ].map((code) => {
                    const a = s1.route.stops.find((s) => s.station.code === code),
                      b = s2.route.stops.find((s) => s.station.code === code);
                    const oldTime = a ? formatMinutes(a.departureMinutes ?? a.arrivalMinutes) : '—',
                      newTime = b ? formatMinutes(b.departureMinutes ?? b.arrivalMinutes) : '—';
                    return (
                      <tr
                        className={`border-b border-line ${oldTime !== newTime ? 'bg-[#FFF8E9]' : ''}`}
                        key={code}
                      >
                        <td className="py-2">{b?.station.name ?? a?.station.name}</td>
                        <td>{oldTime}</td>
                        <td>{newTime}</td>
                        <td className="font-semibold text-xs">
                          {oldTime === newTime
                            ? 'Без змін'
                            : !a
                              ? 'Нова зупинка'
                              : !b
                                ? 'Видалено'
                                : 'Змінено'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted mt-3">
              Дні курсування: {s1.calendar.weekdays} → {s2.calendar.weekdays}
            </p>
          </div>
        )}
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="surface p-5">
          <h2 className="font-extrabold mb-3">Оперативна подія</h2>
          <p className="text-xs text-muted mb-3">
            Лише вручну внесені дані. Не позначаються як автоматично підтверджені.
          </p>
          <div className="space-y-3">
            <label>
              <span className="small-label">Розклад</span>
              <select
                className="field"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">Оберіть</option>
                {scheduleOptions}
              </select>
            </label>
            <label>
              <span className="small-label">Дата рейсу</span>
              <input
                className="field"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              <span className="small-label">Затримка, хв</span>
              <input
                className="field"
                type="number"
                min="0"
                max="1440"
                value={delay}
                onChange={(e) => setDelay(e.target.value)}
              />
            </label>
            <label className="flex gap-2 items-center text-sm">
              <input
                type="checkbox"
                checked={canceled}
                onChange={(e) => setCanceled(e.target.checked)}
              />{' '}
              Скасовано
            </label>
            <label>
              <span className="small-label">Опис / джерело</span>
              <input className="field" value={msg} onChange={(e) => setMsg(e.target.value)} />
            </label>
            <button
              disabled={!selected || loading}
              className="btn btn-primary"
              onClick={() =>
                run(() =>
                  postJSON('/api/admin/events', {
                    scheduleId: selected,
                    date,
                    delayMinutes: Number(delay),
                    canceled,
                    message: msg,
                  }),
                )
              }
            >
              Зберегти подію
            </button>
          </div>
        </div>
        <div className="surface p-5">
          <h2 className="font-extrabold mb-3">Виняток календаря</h2>
          <p className="text-xs text-muted mb-3">
            Тимчасово дозволяє або забороняє курсування в певний день.
          </p>
          <p className="text-sm font-semibold mb-2">
            {chosen
              ? `${chosen.train.number} · календар ${chosen.calendar.weekdays}`
              : 'Спочатку оберіть розклад ліворуч'}
          </p>
          <label className="flex gap-2 items-center text-sm mb-3">
            <input
              type="checkbox"
              checked={exceptionOp}
              onChange={(e) => setExceptionOp(e.target.checked)}
            />{' '}
            Поїзд курсує цього дня
          </label>
          <button
            disabled={!chosen || loading}
            className="btn btn-light"
            onClick={() =>
              run(() =>
                postJSON('/api/admin/calendar-exceptions', {
                  calendarId: chosen?.calendar.id,
                  date,
                  operates: exceptionOp,
                  note: 'Ручне редагування календаря',
                }),
              )
            }
          >
            Зберегти виняток
          </button>
        </div>
      </div>
    </div>
  );
}
