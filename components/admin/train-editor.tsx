'use client';
import { useState } from 'react';
import { X } from 'lucide-react';
import { StationDictionary } from '@/components/station-dictionary';
import { todayKyiv, shiftDay, formatMinutes } from '@/lib/dates';
import { dateISO, postJSON } from '@/components/admin/helpers';
import type { RunAction, Schedule, Station } from '@/components/admin/types';

export function TrainEditor({
  stations,
  schedules,
  loading,
  run,
}: {
  stations: Station[];
  schedules: Schedule[];
  loading: boolean;
  run: (fn: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [trainId, setTrainId] = useState(''),
    [number, setNumber] = useState(''),
    [title, setTitle] = useState(''),
    [weekdays, setWeekdays] = useState('1111111'),
    [startsOn, setStartsOn] = useState(todayKyiv()),
    [endsOn, setEndsOn] = useState(shiftDay(todayKyiv(), 365)),
    [status, setStatus] = useState('DRAFT'),
    [note, setNote] = useState(''),
    [sourceUrl, setSourceUrl] = useState(''),
    [sourceName, setSourceName] = useState('Ручне внесення'),
    [lines, setLines] = useState('LVIV,06:40,06:40\nPUSTOMYTY,07:05,07:07\nSTRYI,08:05,08:05');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const stops = lines
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const [stationCode, arrival, departure, km] = line.split(',').map((x) => x.trim());
        return {
          stationCode,
          arrival: arrival || null,
          departure: departure || null,
          distanceKm: km ? Number(km) : null,
        };
      });
    await run(() =>
      postJSON('/api/admin/trains', {
        trainId: trainId || undefined,
        number,
        title,
        weekdays,
        startsOn,
        endsOn,
        status,
        note,
        sourceName,
        sourceUrl,
        stops,
        type: 'Приміський',
      }),
    );
  }
  return (
    <form onSubmit={submit} className="surface p-5 sm:p-6 space-y-5 admin-schedule-form">
      <div>
        <h2 className="text-lg font-semibold">Розклад поїзда</h2>
        <p className="text-muted text-sm mt-1">Новий рейс або зміни до наявного.</p>
      </div>
      <label className="block">
        <span className="small-label">Взяти за основу чинний розклад</span>
        <select
          className="field"
          aria-label="Розклад для редагування"
          onChange={(e) => {
            const s = schedules.find((s) => s.id === e.target.value);
            if (!s) {
              setTrainId('');
              return;
            }
            setTrainId(s.trainId);
            setNumber(s.train.number);
            setTitle(s.train.title);
            setStartsOn(dateISO(s.startsOn));
            setEndsOn(dateISO(s.endsOn));
            setWeekdays(s.calendar.weekdays);
            setSourceName(s.source.name);
            setSourceUrl(s.source.url ?? '');
            setNote(s.note);
            setStatus('DRAFT');
            setLines(
              s.route.stops
                .map((x) =>
                  [
                    x.station.code,
                    x.arrivalMinutes === null ? '' : formatMinutes(x.arrivalMinutes),
                    x.departureMinutes === null ? '' : formatMinutes(x.departureMinutes),
                    x.distanceKm ?? '',
                  ].join(','),
                )
                .join(String.fromCharCode(10)),
            );
          }}
        >
          <option value="">Новий поїзд</option>
          {schedules.map((s) => (
            <option key={s.id} value={s.id}>
              {s.train.number} · {s.train.title} · v{s.version}
            </option>
          ))}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <label>
          <span className="small-label">Номер поїзда</span>
          <input
            className="field"
            required
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="6013"
          />
        </label>
        <label className="sm:col-span-2">
          <span className="small-label">Назва маршруту</span>
          <input
            className="field"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Львів — Стрий"
          />
        </label>
        <label>
          <span className="small-label">Чинний від</span>
          <input
            className="field"
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
          />
        </label>
        <label>
          <span className="small-label">Чинний до</span>
          <input
            className="field"
            type="date"
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
          />
        </label>
        <label>
          <span className="small-label">Статус</span>
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="DRAFT">Чернетка</option>
            <option value="PUBLISHED">Опублікувати</option>
          </select>
        </label>
      </div>
      <div>
        <span className="small-label">Дні курсування</span>
        <div className="flex flex-wrap gap-2">
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((day, i) => (
            <label
              key={day}
              className={`cursor-pointer rounded-lg px-3 py-2 border text-sm font-bold ${weekdays[i] === '1' ? 'border-forest text-forest bg-moss' : 'border-line text-muted bg-white'}`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={weekdays[i] === '1'}
                onChange={(e) =>
                  setWeekdays(
                    weekdays.slice(0, i) + (e.target.checked ? '1' : '0') + weekdays.slice(i + 1),
                  )
                }
              />
              {day}
            </label>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="admin-route-stops" className="small-label">
          Зупинки
        </label>
        <textarea
          id="admin-route-stops"
          rows={7}
          className="field font-mono !text-sm"
          value={lines}
          onChange={(e) => setLines(e.target.value)}
          spellCheck={false}
        />
        <p className="text-xs text-muted mt-2">
          Рядок: код, прибуття, відправлення, км. Наприклад: UZ-4063,,16:10,0. Після півночі: 24:15,
          25:30.
        </p>
      </div>
      <details className="admin-form-details">
        <summary>Знайти код станції</summary>
        <StationDictionary
          stations={stations}
          onInsert={(code) =>
            setLines((value) => value + (value.trim() ? '\n' : '') + code + ',,,')
          }
        />
      </details>
      <details className="admin-form-details">
        <summary>Джерело та примітки</summary>
        <div className="space-y-4 pt-4">
          {' '}
          <div className="grid sm:grid-cols-2 gap-4">
            <label>
              <span className="small-label">Назва джерела</span>
              <input
                className="field"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
              />
            </label>
            <label>
              <span className="small-label">Посилання на джерело</span>
              <input
                className="field"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
              />
            </label>
          </div>
          <label className="block">
            <span className="small-label">Примітки</span>
            <textarea
              className="field"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
      </details>
      <div className="admin-form-footer">
        <p>
          {status === 'DRAFT'
            ? 'Чернетку видно лише в адмінці.'
            : 'Після збереження розклад буде доступний у пошуку.'}
        </p>
        <button className="btn btn-primary" disabled={loading}>
          {loading
            ? 'Зберігаємо…'
            : status === 'DRAFT'
              ? 'Зберегти чернетку'
              : 'Опублікувати розклад'}
        </button>
      </div>
    </form>
  );
}
