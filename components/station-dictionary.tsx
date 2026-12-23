'use client';
import { useState } from 'react';
import { Search, Copy, Download, Plus, ExternalLink } from 'lucide-react';
import { stationLatin } from '@/lib/station-names';
import { csvDocument } from '@/lib/csv';
export type DictionaryStation = {
  id: string;
  name: string;
  nameEn?: string | null;
  code: string;
  slug: string;
  region: string;
  aliases: string;
};
export function StationDictionary({
  stations,
  onInsert,
  onEdit,
}: {
  stations: DictionaryStation[];
  onInsert?: (code: string) => void;
  onEdit?: (id: string) => void;
}) {
  const [query, setQuery] = useState(''),
    [copied, setCopied] = useState('');
  const q = query.trim().toLowerCase(),
    rows = stations.filter((s) =>
      [s.name, s.nameEn, stationLatin(s.name), s.code, s.aliases, s.slug]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
    } catch {
      setCopied('Не вдалося скопіювати');
    }
  }
  function download() {
    const csv = csvDocument([
      [
        'Код станції',
        'Українська назва',
        'Англійська назва (внесена вручну)',
        'Автоматична транслітерація',
        'URL-slug',
        'Регіон',
      ],
      ...rows.map((s) => [s.code, s.name, s.nameEn ?? '', stationLatin(s.name), s.slug, s.region]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'station-dictionary.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="surface p-5 space-y-4 min-w-0">
      <div className="flex justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-extrabold">Довідник станцій і кодів</h2>
          <p className="text-xs text-muted mt-2 max-w-2xl leading-relaxed">
            UZ-4063 — наш код на основі sid=4063 з офіційного розкладу. Це не універсальний код
            УЗ/ЄСР. LVIV та інші буквені коди — окремі внутрішні коди. У розклад вставляйте саме
            значення колонки «Код».
          </p>
        </div>
        <button type="button" onClick={download} className="btn btn-light text-xs">
          <Download size={15} /> CSV довідника
        </button>
      </div>
      <label className="flex gap-2 items-center">
        <Search size={18} className="text-muted shrink-0" />
        <input
          className="field"
          aria-label="Пошук у довіднику станцій"
          placeholder="Назва, UZ-4063, Truskavets або буквений код"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p className="text-xs text-muted">
        Знайдено: {rows.length}. Англійська назва заповнюється вручну; підказка транслітерації не є
        підтвердженою офіційною назвою. URL-slug — адреса сторінки, не назва й не код для імпорту.
      </p>
      <div className="overflow-auto max-h-[530px] rounded-xl border border-line">
        <table className="w-full text-xs min-w-[690px] text-left">
          <thead className="sticky top-0 bg-[#f1f5fd] text-muted">
            <tr>
              {['Код', 'Українська назва', 'Назва латиницею', 'URL-slug', 'Дії'].map((x) => (
                <th className="p-3 font-medium" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-t border-line hover:bg-[#f8faff]">
                <td className="p-3 font-mono font-bold text-forest whitespace-nowrap">{s.code}</td>
                <td className="p-3">
                  <strong>{s.name}</strong>
                  <small className="block text-muted mt-1">{s.region}</small>
                </td>
                <td className="p-3">
                  {s.nameEn || stationLatin(s.name)}
                  <small className="block text-muted mt-1">
                    {s.nameEn ? 'Внесено вручну' : 'Підказка транслітерації'}
                  </small>
                </td>
                <td className="p-3 text-muted">{s.slug}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-light !p-2"
                      title="Копіювати код"
                      aria-label={'Копіювати ' + s.code}
                      onClick={() => void copy(s.code)}
                    >
                      <Copy size={14} />
                    </button>
                    {onInsert && (
                      <button
                        type="button"
                        className="btn btn-light !p-2"
                        onClick={() => onInsert(s.code)}
                        title="Додати рядок зупинки"
                        aria-label={'Додати ' + s.name}
                      >
                        <Plus size={14} />
                      </button>
                    )}
                    {onEdit && (
                      <button
                        type="button"
                        className="text-forest font-semibold"
                        onClick={() => onEdit(s.id)}
                      >
                        Редагувати
                      </button>
                    )}
                    {/^UZ-\d+$/.test(s.code) && (
                      <a
                        className="btn btn-light !p-2"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Станція у першоджерелі"
                        href={
                          'https://swrailway.gov.ua/timetable/eltrain3-3/?sid=' + s.code.slice(3)
                        }
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-5 text-muted text-sm">Станцій за цим запитом немає.</p>}
      </div>
      <p role="status" className="text-xs text-forest">
        {copied && (copied.startsWith('Не ') ? copied : 'Скопійовано: ' + copied)}
      </p>
    </section>
  );
}
