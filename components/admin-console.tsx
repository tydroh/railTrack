'use client';
import { StationDictionary } from '@/components/station-dictionary';
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileUp,
  History,
  MapPin,
  Megaphone,
  Plus,
  RefreshCw,
  TrainFront,
  TriangleAlert,
  X,
} from 'lucide-react';
import { ImportEditor } from '@/components/admin/import-editor';
import { NoticeEditor } from '@/components/admin/notice-editor';
import { StationEditor } from '@/components/admin/station-editor';
import { TrainEditor } from '@/components/admin/train-editor';
import { VersionsEditor } from '@/components/admin/versions-editor';
import type { Schedule, Station } from '@/components/admin/types';

export function AdminConsole() {
  const [tab, setTab] = useState<
    'overview' | 'stations' | 'train' | 'import' | 'notices' | 'versions' | 'dictionary'
  >('overview');
  const [editStationId, setEditStationId] = useState('');
  const [stations, setStations] = useState<Station[]>([]),
    [schedules, setSchedules] = useState<Schedule[]>([]);
  const [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  async function refresh() {
    try {
      const [a, b] = await Promise.all([
        fetch('/api/admin/stations').then((r) => r.json()),
        fetch('/api/admin/schedules').then((r) => r.json()),
      ]);
      setStations(a.stations ?? []);
      setSchedules(b.schedules ?? []);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 6500);
    return () => clearTimeout(timer);
  }, [message]);
  const tabs = [
    { id: 'overview', label: 'Огляд', icon: Database },
    { id: 'stations', label: 'Станції', icon: MapPin },
    { id: 'dictionary', label: 'Довідник кодів', icon: Database },
    { id: 'train', label: 'Розклади', icon: TrainFront },
    { id: 'import', label: 'CSV-імпорт', icon: FileUp },
    { id: 'notices', label: 'Оголошення', icon: Megaphone },
    { id: 'versions', label: 'Версії та події', icon: History },
  ] as const;
  async function run(callback: () => Promise<unknown>) {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const result = await callback();
      const r = result as
        | {
            dryRun?: boolean;
            deletedId?: string;
            result?: { trainNumber: string; version: number; status: string };
          }
        | undefined;
      setMessage(
        r?.deletedId
          ? 'Чернетку видалено.'
          : r?.result
            ? `№${r.result.trainNumber}, версія ${r.result.version}: ${r.result.status === 'PUBLISHED' ? 'опубліковано' : 'збережено як чернетку'}.`
            : r?.dryRun
              ? 'Перевірку завершено без запису.'
              : 'Зміни збережено.',
      );
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex overflow-x-auto gap-2 pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setTab(item.id);
              setMessage('');
              setError('');
            }}
            className={`btn !text-xs !py-2.5 ${tab === item.id ? 'btn-primary' : 'btn-light'}`}
          >
            <item.icon size={15} />
            {item.label}
          </button>
        ))}
        <button
          onClick={() => void refresh()}
          aria-label="Оновити"
          className="btn btn-light !py-2.5"
        >
          <RefreshCw size={16} />
        </button>
      </div>
      {(message || error) && (
        <div
          className={`admin-toast ${error ? 'admin-toast-error' : ''}`}
          role={error ? 'alert' : 'status'}
          aria-atomic="true"
        >
          {error ? <TriangleAlert size={20} /> : <CheckCircle2 size={20} />}
          <div>
            <strong>{error ? 'Не вдалося зберегти' : 'Готово'}</strong>
            <p>{error || message}</p>
          </div>
          <button
            type="button"
            aria-label="Закрити повідомлення"
            onClick={() => {
              setMessage('');
              setError('');
            }}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {tab === 'overview' && (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { number: stations.length, label: 'Станцій' },
              { number: new Set(schedules.map((x) => x.train.number)).size, label: 'Поїздів' },
              {
                number: schedules.filter((x) => x.status === 'PUBLISHED').length,
                label: 'Опублікованих графіків',
              },
            ].map((x) => (
              <div className="surface p-5" key={x.label}>
                <div className="text-4xl font-extrabold tracking-tight">{x.number}</div>
                <div className="text-muted text-sm mt-1">{x.label}</div>
              </div>
            ))}
          </div>
          <div className="surface p-6">
            <h2 className="font-extrabold text-lg mb-2">Керування даними</h2>
            <p className="text-sm text-muted">
              Додайте станції, створіть розклади вручну або імпортуйте CSV. Новий графік створює
              версію без видалення попередньої. Публікуйте тільки після перевірки джерела.
            </p>
            <div className="flex gap-2 flex-wrap mt-5">
              <button className="btn btn-soft text-sm" onClick={() => setTab('train')}>
                <Plus size={15} /> Додати поїзд
              </button>
              <button className="btn btn-light text-sm" onClick={() => setTab('import')}>
                <FileUp size={15} /> Імпорт розкладів
              </button>
            </div>
          </div>
        </>
      )}
      {tab === 'dictionary' && (
        <StationDictionary
          stations={stations}
          onEdit={(id) => {
            setEditStationId(id);
            setTab('stations');
          }}
        />
      )}
      {tab === 'stations' && (
        <StationEditor initialId={editStationId} stations={stations} loading={loading} run={run} />
      )}
      {tab === 'train' && (
        <TrainEditor schedules={schedules} stations={stations} loading={loading} run={run} />
      )}
      {tab === 'import' && <ImportEditor loading={loading} run={run} />}
      {tab === 'notices' && <NoticeEditor schedules={schedules} loading={loading} run={run} />}
      {tab === 'versions' && <VersionsEditor schedules={schedules} loading={loading} run={run} />}
    </div>
  );
}
