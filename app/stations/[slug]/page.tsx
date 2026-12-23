import { RouteMapSection } from '@/components/route-map-section';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { lookupServices } from '@/lib/service-lookup';
import { ServiceTable } from '@/components/service-table';
import { todayKyiv, isIsoDay } from '@/lib/dates';
export const dynamic = 'force-dynamic';
export default async function StationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string; scope?: string }>;
}) {
  const { slug } = await params,
    raw = await searchParams;
  const station = await db.station.findUnique({ where: { slug } });
  if (!station) notFound();
  const date = raw.date && isIsoDay(raw.date) ? raw.date : todayKyiv(),
    allDays = false;
  const rows = await lookupServices({ stationIds: [station.id], date: allDays ? null : date });
  return (
    <div className="container-page py-9">
      <Link href="/lookup?mode=station" className="text-forest text-sm">
        ← Пошук станції або населеного пункту
      </Link>
      <div className="eyebrow mt-6">Усі поїзди станції</div>
      <h1 className="section-heading mt-2">{station.name}</h1>
      <p className="text-muted text-sm mt-2">{station.region}</p>
      <RouteMapSection stationId={station.id} />
      <form className="surface lookup-form mt-6 mb-6" method="GET">
        <label>
          <span className="small-label">Дата</span>
          <input className="field" type="date" name="date" defaultValue={date} />
        </label>
        <button className="btn btn-primary" type="submit">
          Показати поїзди
        </button>
      </form>
      <ServiceTable rows={rows} allDays={allDays} />
    </div>
  );
}
