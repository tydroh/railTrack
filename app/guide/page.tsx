import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { todayKyiv, dayDate, isoDay } from '@/lib/dates';
import { RailwayGuide } from '@/components/railway-guide';
export const metadata: Metadata = { title: 'Довідник пасажира' };
export const dynamic = 'force-dynamic';
export default async function GuidePage() {
  const today = todayKyiv();
  const schedules = await db.schedule.findMany({
    where: {
      status: 'PUBLISHED',
      train: { active: true },
      source: { kind: 'OFFICIAL', verified: true },
      endsOn: { gte: dayDate(today) },
    },
    orderBy: [{ startsOn: 'desc' }, { version: 'desc' }],
    include: {
      train: true,
      calendar: true,
      source: true,
      route: { select: { _count: { select: { stops: true } } } },
    },
  });
  const chosen = new Map<string, (typeof schedules)[number]>();
  for (const s of schedules) {
    const prev = chosen.get(s.trainId),
      current = isoDay(s.startsOn) <= today;
    if (
      !prev ||
      (current && isoDay(prev.startsOn) > today) ||
      (!current && isoDay(prev.startsOn) > isoDay(s.startsOn))
    )
      chosen.set(s.trainId, s);
  }
  const trains = [...chosen.values()]
    .map((s) => ({
      id: s.trainId,
      number: s.train.number,
      title: s.train.title,
      calendar: s.calendar.name,
      startsOn: isoDay(s.startsOn),
      endsOn: isoDay(s.endsOn),
      stops: s.route._count.stops,
      sourceUrl: s.source.url ?? 'https://lv.uz.gov.ua/?page_id=24',
      date: isoDay(s.startsOn) > today ? isoDay(s.startsOn) : today,
    }))
    .sort(
      (a, b) =>
        a.number.localeCompare(b.number, 'uk', { numeric: true }) ||
        a.title.localeCompare(b.title, 'uk'),
    );
  return (
    <div className="container-page guide-page">
      <div className="eyebrow">Довідник пасажира</div>
      <h1 className="section-heading mt-2">Залізниця простими словами</h1>
      <p className="guide-intro">
        Поїзди й напрямки, корисні пояснення та відповіді перед подорожжю.
      </p>
      <RailwayGuide trains={trains} />
    </div>
  );
}
