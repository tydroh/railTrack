"use client";
import { useState } from "react";
import { filterChanges } from "@/lib/change-filters";
import Link from "next/link";
import { ChevronDown, MapPin, CalendarDays, Search, X } from "lucide-react";
import type { RouteNotice } from "@/lib/route-notices";
function date(value: string) {
  return new Date(value + "T12:00:00").toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "long",
  });
}
export function ScheduleChanges({
  notices,
  full = false,
}: {
  notices: RouteNotice[];
  full?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const showAll = full || expanded;
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("all"),
    [day, setDay] = useState("");
  const filtered = filterChanges(notices, { query, kind, date: day });
  const active = !!query || kind !== "all" || !!day;
  function clear() {
    setQuery("");
    setKind("all");
    setDay("");
  }
  if (!notices.length) return null;
  return (
    <section className="surface p-5 sm:p-7 schedule-changes">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h2 className="text-xl font-extrabold">Зміни розкладу</h2>
        {!full && (
          <Link href="/changes" className="text-xs text-forest">
            Усі зміни ↗
          </Link>
        )}
      </div>
      <div className="delay-overview-list">
        {!full && expanded && (
          <div className="flex justify-end mb-3">
            <button type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-forest" aria-expanded={expanded} onClick={() => { setExpanded(false); clear(); }}>
              Згорнути повідомлення <ChevronDown size={16} className="rotate-180" />
            </button>
          </div>
        )}
        <div className="changes-filter-panel" hidden={!showAll}>
          <div className="changes-filters">
            <label className="changes-query">
              <span>Поїзд, напрямок або станція</span>
              <div>
                <Search size={16} />
                <input
                  aria-label="Пошук змін"
                  placeholder="Наприклад: 6011 або Дрогобич"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </label>
            <label>
              <span>Тип повідомлення</span>
              <select
                aria-label="Тип зміни"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="all">Усі типи</option>
                <option value="SCHEDULE">Зміни розкладу</option>
                <option value="CANCEL">Скасування</option>
                <option value="INFO">Інформація</option>
              </select>
            </label>
            <label>
              <span>Діє на дату</span>
              <input
                aria-label="Дата дії зміни"
                type="date"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
          </div>
          <div className="changes-filter-result">
            <span role="status">
              Знайдено {filtered.length} повідомлень
              {active ? ` із ${notices.length}` : ""}
            </span>
            {active && (
              <button type="button" onClick={clear}>
                <X size={14} /> Скинути фільтри
              </button>
            )}
          </div>
        </div>
        <div className="space-y-3 mt-3">
          {!filtered.length && (
            <div className="changes-filter-empty">
              <strong>За цими фільтрами повідомлень немає</strong>
              <p>Спробуйте іншу назву, дату або тип зміни.</p>
              <button type="button" className="btn btn-light" onClick={clear}>
                Показати всі зміни
              </button>
            </div>
          )}
          {(showAll ? filtered : filtered.slice(0, 3)).map((n) => (
            <details className="schedule-change-item" key={n.id}>
              <summary>
                <div className="change-summary-content">
                  <div className="change-summary-top">
                    {n.trainNumber && (
                      <span className="change-train">№ {n.trainNumber}</span>
                    )}
                    <strong>{n.routeName ?? n.title}</strong>
                    {n.startsOn && (
                      <span className="change-date">
                        <CalendarDays size={13} /> Із {date(n.startsOn)}
                      </span>
                    )}
                  </div>
                  {!!n.affectedStations?.length && (
                    <div className="change-stations-preview">
                      <MapPin size={13} />
                      <span>
                        Змінений час:{" "}
                        {n.affectedStations
                          .slice(0, 3)
                          .map((s) => s.name)
                          .join(", ")}
                        {n.affectedStations.length > 3
                          ? ` та ще ${n.affectedStations.length - 3}`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>
                <ChevronDown size={16} />
              </summary>
              {n.affectedStations?.length ? (
                <div className="service-table-scroll change-times">
                  <table>
                    <thead>
                      <tr>
                        <th>Станція</th>
                        <th>Було: прибуття</th>
                        <th>Було: відправлення</th>
                        <th>Стало: прибуття</th>
                        <th>Стало: відправлення</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(n.fullRoute ?? n.affectedStations).map((s, i) => (
                        <tr key={i}>
                          <td>
                            <strong>{s.name}</strong>
                            {s.kind !== "time" && (
                              <small>
                                {s.kind === "added"
                                  ? "Додана зупинка"
                                  : "Прибрана зупинка"}
                              </small>
                            )}
                          </td>
                          <td>{s.beforeArrival}</td>
                          <td>{s.beforeDeparture}</td>
                          <td>{s.arrival}</td>
                          <td>{s.departure}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>{n.description}</p>
              )}
              {n.affectedStations?.length &&
              n.description.includes("Курсування:") ? (
                <p>
                  {n.description
                    .split(String.fromCharCode(10))
                    .filter((s) => s.startsWith("Курсування:"))
                    .join(String.fromCharCode(10))}
                </p>
              ) : null}
              <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer">
                Офіційний розклад — першоджерело ↗
              </a>
            </details>
          ))}
        </div>
        {!full && notices.length > 3 && (
          <div className="flex justify-end">
          <button type="button" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-forest" aria-expanded={expanded} onClick={() => { setExpanded(!expanded); clear(); }}>
            {expanded ? 'Згорнути повідомлення' : `Розгорнути повідомлення (ще ${notices.length - 3})`}
            <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
          </button>
          </div>
        )}
      </div>
    </section>
  );
}
