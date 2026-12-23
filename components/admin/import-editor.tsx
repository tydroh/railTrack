'use client';
import { useState } from 'react';
import { Download, FileUp, ShieldCheck } from 'lucide-react';
import { postJSON } from '@/components/admin/helpers';
import type { RunAction } from '@/components/admin/types';

export function ImportEditor({
  loading,
  run,
}: {
  loading: boolean;
  run: (fn: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [csv, setCsv] = useState(''),
    [publish, setPublish] = useState(false),
    [sourceName, setSourceName] = useState('Імпортований розклад'),
    [sourceUrl, setSourceUrl] = useState(''),
    [preview, setPreview] = useState('');
  async function send(dryRun: boolean) {
    setPreview('');
    await run(async () => {
      const response = await postJSON('/api/admin/import', {
        csv,
        dryRun,
        publish,
        sourceName,
        sourceUrl,
      });
      setPreview(
        `${dryRun ? 'Перевірено без запису' : 'Імпортовано'}: ${response.summary?.trains} поїздів, ${response.summary?.rows} рядків. ${response.summary?.trainNumbers?.join(', ')}`,
      );
      return response;
    });
  }
  return (
    <div className="surface p-5 sm:p-7 space-y-5">
      <div>
        <h2 className="text-xl font-extrabold">Імпорт CSV-файлу</h2>
        <p className="text-sm text-muted mt-1">
          Підтримується один рядок на кожну зупинку. Перед збереженням перевірте формат, дати та
          станції.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="btn btn-light text-sm">
          <FileUp size={16} /> Вибрати CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setCsv(await file.text());
            }}
          />
        </label>
        <a href="/import-example.csv" className="btn btn-light text-sm" download>
          <Download size={16} /> Завантажити шаблон
        </a>
      </div>
      <textarea
        className="field !font-mono !text-xs"
        rows={10}
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        placeholder="trainNumber,title,routeName,weekdays,validFrom,validTo,sequence,stationCode,arrival,departure"
        spellCheck={false}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <label>
          <span className="small-label">Назва джерела</span>
          <input
            className="field"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
          />
        </label>
        <label>
          <span className="small-label">Посилання</span>
          <input
            className="field"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://..."
          />
        </label>
      </div>
      <label className="flex gap-2 items-center text-sm">
        <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />{' '}
        Публікувати після імпорту (інакше чернетки)
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading || !csv.trim()}
          className="btn btn-light"
          onClick={() => void send(true)}
        >
          <ShieldCheck size={16} /> Перевірити без запису
        </button>
        <button
          type="button"
          disabled={loading || !csv.trim()}
          className="btn btn-primary"
          onClick={() => void send(false)}
        >
          <FileUp size={16} /> Імпортувати
        </button>
      </div>
      {preview && <p className="bg-moss rounded-lg p-3 text-sm text-forest">{preview}</p>}
    </div>
  );
}
