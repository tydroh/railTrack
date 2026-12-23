'use client';
import Link from 'next/link';
import { BellRing, CheckCheck } from 'lucide-react';
import { useNotifications } from '@/components/use-notifications';
import { ChangeMarker } from '@/components/change-marker';
import { todayKyiv } from '@/lib/dates';
export function RouteAlerts({ full = false }: { full?: boolean }) {
  const { alerts, unreadCount, error, markRead } = useNotifications();
  const shown = full ? alerts : alerts.filter((a) => !a.readAt).slice(0, 3);
  return (
    <section className="surface p-5 sm:p-6 mb-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex gap-2 items-center text-lg font-extrabold">
          <BellRing size={19} className="text-forest" />{' '}
          {full ? 'Ваші сповіщення' : 'Зміни у ваших маршрутах'}
          {unreadCount > 0 && <span className="chip">{unreadCount} нових</span>}
        </h2>
        {unreadCount > 0 && (
          <button
            className="text-xs text-forest flex items-center gap-1"
            onClick={() => void markRead()}
          >
            <CheckCheck size={15} /> Усе прочитано
          </button>
        )}
      </div>
      <p className="text-xs text-muted mt-2 mb-4">
        Стежимо за підтвердженими змінами розкладу та скасуваннями. Офіційні оголошення перевіряємо
        раз на 15 хвилин, повідомлення на сторінці — кожні 30 секунд.
      </p>
      {error && (
        <p role="alert" className="text-danger text-xs mb-3">
          {error}
        </p>
      )}
      <div className="space-y-3">
        {shown.map((a) => (
          <article key={a.id} className={`route-alert ${a.readAt ? '' : 'unread'}`}>
            <div className="flex items-start gap-2 justify-between">
              <div>
                <p className="text-xs text-muted">{a.payload.routeLabel}</p>
                <h3 className="font-bold text-sm mt-1">{a.payload.notice.title}</h3>
              </div>
              <ChangeMarker notices={[a.payload.notice]} />
            </div>
            <p className="text-xs text-muted mt-2 line-clamp-2">{a.payload.notice.description}</p>
            <div className="flex flex-wrap gap-4 items-center mt-3 text-xs">
              <Link
                className="text-forest font-semibold"
                href={
                  '/search?' +
                  new URLSearchParams({
                    from: a.payload.from,
                    to: a.payload.to,
                    date:
                      a.payload.notice.startsOn && a.payload.notice.startsOn > todayKyiv()
                        ? a.payload.notice.startsOn
                        : todayKyiv(),
                    time: '00:00',
                  })
                }
              >
                Перевірити поїзди →
              </Link>
              {!a.readAt && (
                <button className="text-forest" onClick={() => void markRead(a.id)}>
                  Позначити прочитаним
                </button>
              )}
              <time className="text-muted ml-auto">
                {new Date(a.createdAt).toLocaleString('uk-UA', {
                  timeZone: 'Europe/Kyiv',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </div>
          </article>
        ))}
        {!shown.length && (
          <p className="text-sm text-muted">
            {full
              ? 'Сповіщень поки немає. Збережіть маршрут і залиште стеження увімкненим.'
              : 'Нових повідомлень немає. Стеження можна вимкнути окремо для кожного маршруту.'}
          </p>
        )}
      </div>
      {!full && (
        <Link href="/notifications" className="inline-block text-sm text-forest font-semibold mt-4">
          Усі повідомлення →
        </Link>
      )}
      {full && alerts.length >= 100 && (
        <p className="text-xs text-muted mt-4">Показано 100 останніх повідомлень.</p>
      )}
      <p className="text-[11px] text-muted mt-4">
        Це повідомлення всередині RailTrack UA. Листи та push-сповіщення на закритий телефон не
        надсилаються.
      </p>
    </section>
  );
}
