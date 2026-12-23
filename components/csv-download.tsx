'use client';
import { useState } from 'react';
import { Download } from 'lucide-react';
export function CsvDownload({
  href,
  label = 'CSV',
  className = '',
}: {
  href: string;
  label?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function download() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(href, { headers: { Accept: 'text/csv' } });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw Error(body.error ?? 'Не вдалося створити CSV');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ??
        'railtrack.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не вдалося завантажити CSV');
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="csv-download">
      <button type="button" className={className} onClick={download} disabled={busy}>
        <Download size={14} />
        {busy ? 'Готуємо CSV…' : label}
      </button>
      {error && (
        <span role="alert" className="csv-error">
          {error}
        </span>
      )}
    </span>
  );
}
