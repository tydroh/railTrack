'use client';
import dynamic from 'next/dynamic';
import type { RailMapProps } from '@/components/train-map';
const TrainMap = dynamic(() => import('@/components/train-map').then((x) => x.TrainMap), {
  ssr: false,
  loading: () => <div className="rail-map-loading">Завантажуємо карту…</div>,
});
export function MapLoader(props: RailMapProps) {
  return <TrainMap {...props} />;
}
