'use client';
import { useRef, useId } from 'react';
import { ChevronDown, FileText, X } from 'lucide-react';
import type { RouteNotice } from '@/lib/route-notices';
export function ChangeMarker({ notices = [] }: { notices?: RouteNotice[] }) {
  const dialog = useRef<HTMLDialogElement>(null),
    titleId = useId();
  if (!notices.length) return null;
  return (
    <span className="change-marker">
      <button
        type="button"
        className="change-trigger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        aria-label="Показати зміни розкладу"
        title="Є зміни розкладу — натисніть"
      >
        <span aria-hidden="true">✱</span>
        <span className="sr-only">Зміни розкладу</span>
      </button>
      <dialog
        ref={dialog}
        className="change-dialog"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              e.currentTarget.close();
          }
        }}
      >
        <header className="change-dialog-header">
          <h3 id={titleId}>Зміни розкладу</h3>
          <button
            type="button"
            aria-label="Закрити зміни розкладу"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div className="change-popover">
          {[...notices]
            .sort(
              (a, b) =>
                Number(!(a.fullRoute?.length || a.affectedStations?.length)) -
                Number(!(b.fullRoute?.length || b.affectedStations?.length)),
            )
            .map((n) => (
              <section key={n.id}>
                {!(n.fullRoute?.length || n.affectedStations?.length) ? (
                  <details className="original-notice">
                    <summary>
                      <span className="notice-disclosure-icon">
                        <FileText size={17} />
                      </span>
                      <span className="notice-disclosure-heading">
                        <span className="notice-disclosure-title">{n.title}</span>
                        <span className="notice-disclosure-meta">
                          {n.trainNumber ? `Поїзд №${n.trainNumber} · ` : ''}Офіційне повідомлення
                        </span>
                      </span>
                      <ChevronDown className="notice-disclosure-chevron" size={17} />
                    </summary>
                    <strong>{n.routeName ?? n.title}</strong>
                    <p className="change-description">{n.description}</p>
                    <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer">
                      Офіційне джерело ↗
                    </a>
                  </details>
                ) : (
                  <>
                    <strong>{n.routeName ?? n.title}</strong>
                    {n.routeName && <p>{n.title}</p>}
                    {n.upcoming && (
                      <p className="change-upcoming">Майбутня зміна. На обрану дату ще не діє.</p>
                    )}
                    {(n.fullRoute ?? n.affectedStations)?.length ? (
                      <div className="change-table-scroll">
                        {n.fullRoute && <p>Повний маршрут за новим розкладом</p>}
                        <table>
                          <thead>
                            <tr>
                              <th>Станція</th>
                              <th>
                                Було
                                <br />
                                приб. / відпр.
                              </th>
                              <th>
                                Стало
                                <br />
                                приб. / відпр.
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(n.fullRoute ?? n.affectedStations)!.map((s, i) => (
                              <tr key={i}>
                                <td>{s.name}</td>
                                <td>
                                  {s.beforeArrival} / {s.beforeDeparture}
                                </td>
                                <td>
                                  {s.arrival} / {s.departure}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="change-description">{n.description}</p>
                    )}
                    <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer">
                      Офіційне джерело ↗
                    </a>
                  </>
                )}
              </section>
            ))}
        </div>
      </dialog>
    </span>
  );
}
