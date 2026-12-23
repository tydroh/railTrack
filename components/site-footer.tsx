import Link from 'next/link';
import { TrainFront } from 'lucide-react';
export function SiteFooter() {
  return (
    <footer className="border-t border-line mt-10 pt-6 pb-4 bg-[#edf1f8]">
      <div className="container-page grid gap-5 md:grid-cols-3">
        <div>
          <div className="flex gap-2 items-center font-extrabold text-xl">
            <TrainFront size={23} className="text-forest" /> railtrack.ua
          </div>
          <p className="mt-2 text-sm prose-muted max-w-xs">
            Планування приміських поїздок простими словами. Навчальний вебзастосунок для пошуку,
            порівняння та моніторингу розкладів.
          </p>
        </div>
        <div>
          <h3 className="font-bold mb-2">Можливості</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted">
            <Link href="/search">Пошук поїздів</Link>
            <Link href="/planner">Планувальник поїздок</Link>
            <Link href="/changes">Зміни розкладу</Link>
            <Link href="/stations">Каталог станцій</Link>
            <Link href="/map">Карта маршрутів</Link>
            <Link href="/guide">Довідник пасажира</Link>
          </div>
        </div>
        <div>
          <h3 className="font-bold mb-2">Про дані</h3>
          <p className="text-sm prose-muted">
            Позначка «Демо» означає вигадані тестові графіки. Вони не є чинним офіційним розкладом.
            Кожна поїздка містить інформацію про джерело та перевірку.
          </p>
        </div>
      </div>
      <div className="container-page mt-5 pt-3 border-t border-line text-xs prose-muted flex flex-wrap justify-between gap-2">
        <span>© {new Date().getFullYear()} RailTrack UA</span>
        <span>Зроблено з увагою до кожної подорожі ♡</span>
      </div>
    </footer>
  );
}
