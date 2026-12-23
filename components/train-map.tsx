'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  Popup,
  Polyline,
  useMap,
  ZoomControl,
} from 'react-leaflet';
import { latLngBounds } from 'leaflet';
import { Maximize2, Scan, MapPin } from 'lucide-react';
import type { JourneyLeg } from '@/lib/routing';
import { localClock } from '@/lib/dates';
import { mapSegments, type GeoStop } from '@/lib/map-segments';
type Station = {
  id: string;
  name: string;
  slug: string;
  code: string;
  latitude: number;
  longitude: number;
};
type MapRoute = { id: string; number: string; title: string; points: GeoStop[] };
export type RailMapProps = { legs?: JourneyLeg[]; stationId?: string; scheduleId?: string };
const colors = ['#1754d1', '#7561c5', '#15877b'];
function View({
  points,
  focus,
  revision,
}: {
  points: [number, number][];
  focus?: [number, number];
  revision: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (focus) map.setView(focus, 13);
    else if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1)
      map.fitBounds(latLngBounds(points), { padding: [35, 35], maxZoom: 14 });
  }, [map, points, focus, revision]);
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}
export function TrainMap({ legs, stationId, scheduleId }: RailMapProps) {
  const [data, setData] = useState<{ stations: Station[]; routes: MapRoute[] } | null>(null),
    [error, setError] = useState(''),
    [selected, setSelected] = useState(''),
    [revision, setRevision] = useState(0),
    [attempt, setAttempt] = useState(0),
    [tileError, setTileError] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ids = legs ? [...new Set(legs.map((l) => l.scheduleId))].join(',') : (scheduleId ?? '');
  useEffect(() => {
    const abort = new AbortController();
    setError('');
    fetch(
      '/api/map' +
        (ids
          ? '?ids=' + encodeURIComponent(ids)
          : stationId
            ? '?station=' + encodeURIComponent(stationId)
            : ''),
      { signal: abort.signal },
    )
      .then(async (r) => {
        if (!r.ok) throw Error('Не вдалося завантажити карту.');
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      });
    return () => abort.abort();
  }, [ids, stationId, attempt]);
  const legKey =
    legs
      ?.map((l) =>
        [
          l.tripId,
          l.fromSequence,
          l.toSequence,
          l.fullStops.map((s) => s.stationId + ':' + s.stationName).join(','),
        ].join('|'),
      )
      .join(';') ?? '';
  const stations = data?.stations ?? [],
    routes = data?.routes ?? [];
  const byId = useMemo(() => new Map(stations.map((s) => [s.id, s])), [data]);
  const plotted = useMemo(() => {
    if (legs)
      return legs.map((l) => ({
        id: l.tripId,
        number: l.trainNumber,
        title: l.trainTitle,
        from: l.fromSequence,
        to: l.toSequence,
        points: l.fullStops.map((s) => {
          const p = byId.get(s.stationId);
          return {
            stationId: s.stationId,
            name: s.stationName,
            sequence: s.sequence,
            latitude: p?.latitude ?? null,
            longitude: p?.longitude ?? null,
          };
        }),
      }));
    return (selected ? routes.filter((r) => r.id === selected) : stationId ? [] : routes).map(
      (r) => ({ ...r, from: -Infinity, to: Infinity }),
    );
  }, [data, legKey, selected, stationId]);
  const routeIds = useMemo(
    () => new Set(plotted.flatMap((r) => r.points.map((p) => p.stationId))),
    [plotted],
  );
  const focusStation = stationId ? byId.get(stationId) : undefined;
  const markers = useMemo(
    () =>
      stationId && !focusStation
        ? []
        : legs || selected || scheduleId
          ? stations.filter((s) => routeIds.has(s.id))
          : focusStation
            ? stations.filter(
                (s) =>
                  Math.abs(s.latitude - focusStation.latitude) < 0.09 &&
                  Math.abs(s.longitude - focusStation.longitude) < 0.12,
              )
            : stations,
    [data, plotted, stationId],
  );
  const points = useMemo(
    () => markers.map((s) => [s.latitude, s.longitude] as [number, number]),
    [markers],
  );
  const focus = useMemo(
    () =>
      focusStation
        ? ([focusStation.latitude, focusStation.longitude] as [number, number])
        : undefined,
    [focusStation],
  );
  const selectedStops = new Set(legs?.flatMap((l) => l.stops.map((s) => s.stationId)) ?? []);
  const endpoints = new Set(
    legs ? [legs[0].fromId, legs.at(-1)!.toId] : stationId ? [stationId] : [],
  );
  const missing = plotted
    .flatMap((r) => r.points)
    .filter((p) => p.latitude === null || p.longitude === null).length;
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await box.current?.requestFullscreen();
    } catch {
      setError('Не вдалося відкрити повний екран.');
    }
  }
  if (!data)
    return (
      <div className="rail-map-loading" role="status">
        {error || 'Завантажуємо карту…'}
        {error && (
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Спробувати ще раз
          </button>
        )}
      </div>
    );
  if (!markers.length)
    return (
      <div className="rail-map-loading">
        Для цих зупинок координати ще не підтверджені.{' '}
        <a href="https://lv.uz.gov.ua/?page_id=24" target="_blank" rel="noopener noreferrer">
          Відкрити офіційне джерело ↗
        </a>
      </div>
    );
  return (
    <div className="rail-map">
      <div className="rail-map-toolbar">
        {!legs && !stationId && !scheduleId && (
          <label>
            <span className="small-label">Маршрут на карті</span>
            <select
              className="field"
              aria-label="Маршрут на карті"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Уся мережа</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  №{r.number} · {r.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="rail-map-legend">
          {plotted.length <= 3 &&
            plotted.map((r, i) => (
              <span key={r.id}>
                <i style={{ background: colors[i % colors.length] }} />№{r.number}
              </span>
            ))}
          {legs && (
            <span>
              <i style={{ background: '#b6c0d0' }} />
              Поза вашою ділянкою
            </span>
          )}
          {legs?.some((l) => l.boardingTransfer) && (
            <span>
              <i className="walk-legend" />
              Перехід пішки
            </span>
          )}
          {stationId && (
            <span>
              <MapPin size={14} />
              {focusStation?.name}
            </span>
          )}
        </div>
      </div>
      <div ref={box} className="rail-map-canvas">
        <div className="rail-map-actions">
          <button
            type="button"
            aria-label="Показати весь маршрут"
            title="Показати весь маршрут"
            onClick={() => setRevision((n) => n + 1)}
          >
            <Scan size={19} />
          </button>
          <button
            type="button"
            aria-label="Карта на весь екран"
            title="На весь екран"
            onClick={() => void fullscreen()}
          >
            <Maximize2 size={19} />
          </button>
        </div>
        <MapContainer
          center={[49.84, 24]}
          zoom={7}
          scrollWheelZoom={false}
          zoomControl={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{ tileerror: () => setTileError(true) }}
          />
          <View points={points} focus={focus} revision={revision} />
          {plotted.flatMap((r, i) =>
            mapSegments(r.points, r.from, r.to).map((segment, j) => (
              <Polyline
                key={r.id + '-' + j}
                positions={segment.positions}
                pathOptions={{
                  color: segment.selected ? colors[i % colors.length] : '#b6c0d0',
                  weight: segment.selected ? 4 : 3,
                  opacity: segment.selected ? 0.85 : 0.55,
                  dashArray: segment.selected ? undefined : '5 6',
                }}
              />
            )),
          )}
          {legs?.map((l) => {
            const walk = l.boardingTransfer,
              a = walk ? byId.get(walk.fromId) : null,
              b = walk ? byId.get(walk.toId) : null;
            return a && b ? (
              <Polyline
                key={'walk-' + l.tripId}
                positions={[
                  [a.latitude, a.longitude],
                  [b.latitude, b.longitude],
                ]}
                pathOptions={{ color: '#bd8124', dashArray: '5 7', weight: 4 }}
              />
            ) : null;
          })}
          {markers.map((s) => (
            <CircleMarker
              key={s.id}
              center={[s.latitude, s.longitude]}
              radius={endpoints.has(s.id) ? 8 : selectedStops.has(s.id) || !legs ? 5 : 3.5}
              pathOptions={{
                color: '#fff',
                weight: 2,
                fillColor: endpoints.has(s.id)
                  ? '#123983'
                  : legs && !selectedStops.has(s.id)
                    ? '#aab6c8'
                    : '#1754d1',
                fillOpacity: 1,
              }}
            >
              <Tooltip permanent={endpoints.has(s.id)} direction="top">
                {s.name}
              </Tooltip>
              <Popup>
                <div className="map-popup-title">{s.name}</div>
                {legs?.flatMap((l) =>
                  l.fullStops
                    .filter((p) => p.stationId === s.id)
                    .map((p) => (
                      <p key={l.tripId + '-' + p.sequence}>
                        №{l.trainNumber}:{' '}
                        {[
                          p.arrivalAt !== null ? 'приб. ' + localClock(p.arrivalAt) : '',
                          p.departureAt !== null ? 'відпр. ' + localClock(p.departureAt) : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )),
                )}
                <a href={'/stations/' + s.slug}>Розклад станції ↗</a>
              </Popup>
            </CircleMarker>
          ))}
          <ZoomControl position="bottomright" />
        </MapContainer>
      </div>
      <p className="rail-map-caption">
        Схема маршруту: лінії з’єднують зупинки й не повторюють точну геометрію колій. Положення
        поїзда наживо не відстежується.{' '}
        {markers.some((s) => !s.code.startsWith('UZ-')) &&
          'Є координати, внесені адміністратором. '}
        <a href="https://lv.uz.gov.ua/?page_id=24" target="_blank" rel="noopener noreferrer">
          Координати: Львівська залізниця ↗
        </a>
      </p>
      {missing > 0 && (
        <p className="text-xs text-muted">
          Без координат: {missing}. На цих ділянках лінію не малюємо.
        </p>
      )}
      {tileError && (
        <p role="status" className="text-xs text-muted">
          Картографічний фон тимчасово недоступний. Зупинки та схема маршруту залишаються на карті.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
