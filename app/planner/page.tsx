import type { Metadata } from 'next';
import { CalendarCheck2, Route, Clock3 } from 'lucide-react';
import { PlanBuilder } from '@/components/plan-builder';
export const metadata: Metadata = { title: 'Туди й назад — планувальник' };
export default function PlannerPage() {
  return (
    <div className="container-page pt-11 pb-16">
      <div className="max-w-3xl mb-8">
        <div className="eyebrow">Планувальник подорожей</div>
        <h1 className="section-heading mt-2">Туди й назад — без зайвих клопотів</h1>
        <p className="text-muted mt-3">
          Оберіть станції та дату — покажемо можливі поїздки туди й назад. Підбір ведеться за
          розкладом, без гарантії стикування при фактичних затримках.
        </p>
      </div>
      <PlanBuilder />
    </div>
  );
}
