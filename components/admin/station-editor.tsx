'use client';
import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { postJSON } from '@/components/admin/helpers';
import type { RunAction, Station } from '@/components/admin/types';

const emptyStation = {
  id: '',
  name: '',
  nameEn: '',
  slug: '',
  code: '',
  region: 'Львівська область',
  aliases: '',
  latitude: '',
  longitude: '',
};

export function StationEditor({
  stations,
  loading,
  run,
  initialId,
}: {
  initialId?: string;
  stations: Station[];
  loading: boolean;
  run: (fn: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [form, setForm] = useState(emptyStation),
    [stationQuery, setStationQuery] = useState('');
  useEffect(() => {
    const s = stations.find((s) => s.id === initialId);
    if (s)
      setForm({
        id: s.id,
        name: s.name,
        nameEn: s.nameEn ?? '',
        slug: s.slug,
        code: s.code,
        region: s.region,
        aliases: s.aliases,
        latitude: s.latitude === null ? '' : String(s.latitude),
        longitude: s.longitude === null ? '' : String(s.longitude),
      });
  }, [initialId, stations]);
  function field(key: keyof typeof emptyStation, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const saved = await run(() =>
      postJSON('/api/admin/stations', {
        ...form,
        id: form.id || undefined,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      }),
    );
    if (saved) setForm(emptyStation);
  }
  return (
    <div className="grid lg:grid-cols-[1fr_1.1fr] gap-5">
      <form onSubmit={submit} className="surface p-6 space-y-4">
        <h2 className="font-extrabold text-lg">
          {form.id ? 'Редагування станції' : 'Нова станція'}
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {(
            [
              { key: 'name', label: 'Назва', hint: 'Дрогобич' },
              { key: 'nameEn', label: 'Англійська назва (необов’язково)', hint: 'Drohobych' },
              { key: 'code', label: 'Унікальний код', hint: 'DROHOBYCH' },
              { key: 'slug', label: 'URL-slug', hint: 'drohobych' },
              { key: 'region', label: 'Регіон', hint: 'Львівська область' },
              { key: 'latitude', label: 'Широта', hint: '49.3504' },
              { key: 'longitude', label: 'Довгота', hint: '23.5056' },
            ] as const
          ).map((f) => (
            <label key={f.key}>
              <span className="small-label">{f.label}</span>
              <input
                className="field"
                value={form[f.key]}
                onChange={(e) => field(f.key, e.target.value)}
                placeholder={f.hint}
                required={!['latitude', 'longitude', 'nameEn'].includes(f.key)}
              />
            </label>
          ))}
        </div>
        <label className="block">
          <span className="small-label">Альтернативні назви</span>
          <input
            className="field"
            value={form.aliases}
            onChange={(e) => field('aliases', e.target.value)}
          />
        </label>
        <button className="btn btn-primary" disabled={loading}>
          <Plus size={16} /> {form.id ? 'Оновити станцію' : 'Зберегти станцію'}
        </button>
        {form.id && (
          <button
            type="button"
            className="btn btn-light ml-2"
            onClick={() => setForm(emptyStation)}
          >
            Скасувати
          </button>
        )}
      </form>
      <div className="surface p-5 max-h-[660px] overflow-auto">
        <h2 className="font-extrabold text-lg mb-4">Станції ({stations.length})</h2>
        <input
          aria-label="Знайти станцію для редагування"
          className="field mb-3"
          placeholder="Назва або код станції"
          value={stationQuery}
          onChange={(e) => setStationQuery(e.target.value)}
        />
        <div className="divide-y divide-line">
          {stations
            .filter((s) =>
              (s.name + ' ' + (s.nameEn ?? '') + ' ' + s.code + ' ' + s.aliases)
                .toLowerCase()
                .includes(stationQuery.toLowerCase()),
            )
            .map((s) => (
              <div key={s.id} className="py-3 flex justify-between gap-2 items-center">
                <div>
                  <div className="font-semibold text-sm">{s.name}</div>
                  <div className="text-muted text-xs">
                    {s.region} · /{s.slug}
                  </div>
                </div>
                <span className="text-[11px] rounded-lg bg-moss text-forest p-2 font-bold">
                  {s.code}
                </span>
                <button
                  type="button"
                  className="text-xs text-forest font-bold hover:underline"
                  onClick={() =>
                    setForm({
                      id: s.id,
                      name: s.name,
                      nameEn: s.nameEn ?? '',
                      slug: s.slug,
                      code: s.code,
                      region: s.region,
                      aliases: s.aliases,
                      latitude: s.latitude === null ? '' : String(s.latitude),
                      longitude: s.longitude === null ? '' : String(s.longitude),
                    })
                  }
                >
                  Редагувати
                </button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
