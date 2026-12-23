"use client";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { boardingDelayFor, DELAY_URL, type DelayFeed } from "@/lib/delay-types";
import { todayKyiv, kyivTime } from "@/lib/dates";
let request: Promise<DelayFeed> | undefined;
let requestAt = 0;
export function useDelays() {
  const [feed, setFeed] = useState<DelayFeed | null>(null);
  useEffect(() => {
    let active = true;
    function refresh() {
      if (!request || Date.now() - requestAt > 29000) {
        requestAt = Date.now();
        request = fetch("/api/delays")
          .then((r) => {
            if (!r.ok) throw new Error();
            return r.json();
          })
          .catch(() => ({
            available: false,
            fresh: false,
            checkedAt: new Date().toISOString(),
            updatedAt: null,
            sourceUrl: DELAY_URL,
            records: [],
            message: "",
          }));
      }
      request.then((f) => {
        if (active) setFeed(f);
      });
    }
    function resume() {
      if (document.visibilityState === "visible") refresh();
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", refresh);
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return feed;
}
export function delayStamp(s: string) {
  return new Date(s).toLocaleString("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function DelayStatus({
  number,
  day,
  origin,
  destination,
  demo = false,
}: {
  number: string;
  day: string;
  origin: string;
  destination: string;
  demo?: boolean;
}) {
  const feed = useDelays();
  const delay = boardingDelayFor(feed, {
    number,
    serviceDay: day,
    departureAt: kyivTime(day, 0),
    origin,
    destination,
    boarding: origin,
    demo,
  });
  if (!delay) return null;
  return (
    <div
      className="delay-status"
      data-state={delay.stale ? "unknown" : "delayed"}
    >
      <span className="status-dot" />
      <div>
        <strong className="text-xs">{delay.title}</strong>
        <p className="text-xs mt-1">{delay.detail}</p>
        <a
          className="text-[11px] underline"
          href={DELAY_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Джерело УЗ ↗
        </a>
      </div>
    </div>
  );
}
export function DelayOverview() {
  const [expanded, setExpanded] = useState(false);
  const feed = useDelays();
  if (!feed?.available || !feed.records.length) return null;
  return (
    <section className="surface p-5 sm:p-7 delay-overview">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <div>
          <h2 className="text-xl font-extrabold">Повідомлення про затримки</h2>
          <p className="text-xs text-muted mt-2">
            {feed.updatedAt
              ? `Публікація УЗ: ${delayStamp(feed.updatedAt)} (Київ).`
              : ""}
            {!feed.fresh
              ? " Останні опубліковані дані; поточний рух не підтверджений."
              : ""}
          </p>
        </div>
        <a
          href={DELAY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-forest underline"
        >
          На сайті УЗ ↗
        </a>
      </div>
      <div className="delay-overview-list">
        {expanded && (
          <div className="flex justify-end mb-3">
            <button type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-forest" aria-expanded={expanded} onClick={() => setExpanded(false)}>
              Згорнути повідомлення <ChevronDown size={16} className="rotate-180" />
            </button>
          </div>
        )}
        <div className="live-delay-list">
          {(expanded ? feed.records : feed.records.slice(0, 3)).map((r, i) => (
            <details className="live-delay-train" key={`${r.number}-${i}`}>
              <summary>
                <span className="live-delay-number">№ {r.number}</span>
                <span>
                  {r.origin} → {r.destination}
                </span>
                <strong>+{r.minutes} хв</strong>
                <span className="live-delay-expand">
                  Зупинки <ChevronDown size={14} />
                </span>
              </summary>
              <div className="live-delay-route">
                <div className="live-delay-caption">
                  {r.status} · прогноз прибуття в кінцевий пункт:{" "}
                  {r.forecast || "—"} · за розкладом: {r.planned || "—"}
                </div>
                {r.stops?.length ? (
                  <div className="service-table-scroll">
                    <table className="live-stop-table">
                      <thead>
                        <tr>
                          <th>Зупинка</th>
                          <th>Затримка</th>
                          <th>Прогноз прибуття</th>
                          <th>За розкладом</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.stops.map((s, j) => (
                          <tr key={j} data-passed={s.passed}>
                            <td>{s.name}</td>
                            <td>
                              {s.minutes === null ? "—" : `+${s.minutes} хв`}
                            </td>
                            <td>{s.forecast || "—"}</td>
                            <td>{s.planned || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-muted p-3">
                    Деталізацію по зупинках у джерелі не опубліковано.
                  </p>
                )}
                <p className="text-[11px] text-muted mt-3">
                  «—» — даних немає. Прогноз може змінюватися.{" "}
                  <a
                    href={DELAY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Першоджерело ↗
                  </a>
                </p>
              </div>
            </details>
          ))}
        </div>
        {feed.records.length > 3 && (
          <div className="flex justify-end">
          <button type="button" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-forest" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Згорнути повідомлення' : `Розгорнути повідомлення (ще ${feed.records.length - 3})`}
            <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
          </button>
          </div>
        )}
      </div>
    </section>
  );
}
