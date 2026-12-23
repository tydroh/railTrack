"use client";
import { RouteMapSection } from "@/components/route-map-section";
import { ChangeMarker } from "@/components/change-marker";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock3,
  Route as RouteIcon,
  TrainFront,
  Share2,
  Info,
  CircleAlert,
  Heart,
} from "lucide-react";
import { localClock, localDay } from "@/lib/dates";
import { TrainTimeline } from "@/components/train-timeline";
import { CsvDownload } from "@/components/csv-download";
import { JourneyNotices } from "@/components/journey-notices";
import { TicketCheckout } from "@/components/ticket-checkout";
import type { Journey } from "@/lib/routing";
function prettyDuration(mins: number) {
  const h = Math.floor(mins / 60),
    m = mins % 60;
  return [h && `${h} год`, (m || !h) && `${m} хв`].filter(Boolean).join(" ");
}
export function JourneyCard({
  journey,
  showActions = true,
}: {
  journey: Journey;
  showActions?: boolean;
}) {
  const [hasNotices, setHasNotices] = useState(false);
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const first = journey.legs[0],
    last = journey.legs.at(-1)!;
  async function favorite() {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: first.fromId, to: last.toId, label: "" }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.location.href =
          "/login?next=" +
          encodeURIComponent(window.location.pathname + window.location.search);
        return;
      }
      setFeedback(
        res.ok
          ? "Маршрут додано до збережених."
          : (data.error ?? "Не вдалося зберегти маршрут."),
      );
    } catch {
      setFeedback("Помилка збереження.");
    }
    setTimeout(() => setFeedback(""), 3200);
  }
  function share() {
    if (typeof window === "undefined") return;
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setFeedback("Посилання скопійовано");
        setTimeout(() => setFeedback(""), 2500);
      })
      .catch(() => setFeedback("Скопіюйте адресний рядок браузера"));
  }
  const csvUrl =
    "/api/export?" +
    new URLSearchParams({
      from: first.fromId,
      to: last.toId,
      date: localDay(journey.departureAt),
      time: localClock(journey.departureAt),
      mode: "depart",
      sort: "earliest",
      maxTransfers: String(journey.transferCount),
      maxWaitMinutes: String(Math.max(480, ...journey.transferWaits)),
      transferMode: journey.transferCount ? "only" : "any",
      journeyId: journey.id,
      detail: "stops",
    });
  function dayLabel(ms: number) {
    return new Date(ms).toLocaleDateString("uk-UA", {
      timeZone: "Europe/Kyiv",
      day: "numeric",
      month: "long",
    });
  }
  const canOpenCheckout = !journey.demo && !journey.calendar;
  const allRegional = journey.legs.every((leg) => leg.regional);
  return (
    <article className="surface result-card">
      <div
        className={`result-card-summary ${hasNotices || canOpenCheckout ? "has-notices" : ""}`}
      >
        <div className="result-card-main">
          <div className="result-card-meta">
            <div className="result-train-badges">
              {journey.legs.map((leg, index) => (
                <span key={`${leg.tripId}-${index}`} className="result-train-number">
                  {leg.regional ? "Регіональний поїзд " : ""}№ {leg.trainNumber}
                </span>
              ))}
            </div>
            <span className="result-service-type">
              {journey.transferCount === 0
                ? "Прямий рейс"
                : `${journey.transferCount} ${journey.transferCount === 1 ? "пересадка" : "пересадки"}`}
            </span>
            {journey.demo && <span className="chip chip-demo">Демо</span>}
          </div>
          <div className="result-timing">
            <div className="result-endpoint">
              <strong className="timeface">
                {localClock(journey.departureAt)}
              </strong>
              <span>
                {journey.calendar
                  ? "За календарем"
                  : dayLabel(journey.departureAt)}
              </span>
              <b>{first.fromName}</b>
            </div>
            <div className="result-duration">
              <div className="result-duration-line">
                <span>{prettyDuration(journey.durationMinutes)}</span>
              </div>
              {journey.transferCount > 0 && (
                <small>
                  через{" "}
                  {journey.legs
                    .slice(0, -1)
                    .map((l, i) =>
                      journey.legs[i + 1].boardingTransfer
                        ? `${l.toName} → ${journey.legs[i + 1].fromName} (пішки)`
                        : l.toName,
                    )
                    .join(", ")}
                </small>
              )}
            </div>
            <div className="result-endpoint">
              <strong className="timeface">
                {localClock(journey.arrivalAt)}
              </strong>
              <span>
                {journey.calendar
                  ? "За календарем"
                  : dayLabel(journey.arrivalAt)}
              </span>
              <b>{last.toName}</b>
            </div>
          </div>
          {journey.calendar && (
            <details className="journey-calendar">
              <summary>
                Курсує у {journey.calendar.dates.length} днів ·{" "}
                {journey.calendar.startsOn.split("-").reverse().join(".")} —{" "}
                {journey.calendar.endsOn.split("-").reverse().join(".")}
              </summary>
              <div>
                {journey.calendar.dates.map((date) => (
                  <Link
                    key={date}
                    href={
                      "/search?" +
                      new URLSearchParams({
                        from: first.fromId,
                        to: last.toId,
                        date,
                        time: "00:00",
                        maxTransfers: String(journey.transferCount),
                        transferMode: journey.transferCount ? "only" : "any",
                        scope: "date",
                      })
                    }
                  >
                    {date.split("-").reverse().join(".")}
                  </Link>
                ))}
              </div>
            </details>
          )}
          <div className="result-card-bottom">
            <span className="result-route-label">
              <TrainFront size={15} />
              {journey.transferCount
                ? journey.legs
                    .map((l) => `${l.fromName} → ${l.toName}`)
                    .join(" · ")
                : first.trainTitle || `${first.fromName} → ${last.toName}`}
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            >
              {open ? "Згорнути маршрут" : "Деталі маршруту"}
              {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <ChangeMarker
              notices={[
                ...new Map(
                  journey.legs.flatMap((leg) => leg.notices ?? []).map((notice) => [notice.id, notice]),
                ).values(),
              ]}
            />
          </div>
        </div>
        <div className="flex flex-col justify-center">
          <JourneyNotices
            journey={journey}
            onVisibilityChange={setHasNotices}
          />
          {canOpenCheckout && (
            <div className="result-ticket-panel">
              <p className="text-sm font-semibold">Вартість проїзду</p>
              {allRegional ? (
                <p className="text-xs text-muted">Ціну квитка уточнюйте в Укрзалізниці.</p>
              ) : (
                <>
                  <p className="mb-3 text-xs text-muted">Орієнтовна ціна квитків</p>
                  <TicketCheckout
                from={first.fromName}
                to={last.toName}
                day={localDay(first.departureAt)}
                departureAt={first.departureAt}
                number={journey.legs.map((leg) => leg.trainNumber).join(" / ")}
                sections={journey.legs.map((leg) => {
                  const start = leg.stops[0]?.distanceKm;
                  const end = leg.stops.at(-1)?.distanceKm;
                  const distance = start == null || end == null ? 0 : Math.abs(end - start);
                  return {
                    from: leg.fromName,
                    to: leg.toName,
                    number: leg.trainNumber,
                    regional: leg.regional,
                    distance: Number.isFinite(distance) && distance > 0 ? distance : null,
                  };
                })}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {open && (
        <div className="bg-[#F4F7FC] border-t border-line px-4 sm:px-6 py-5">
          <RouteMapSection legs={journey.legs} />
          <div className="space-y-5">
            {journey.legs.map((leg, index) => (
              <div key={`${leg.tripId}-${index}`}>
                <div className="flex items-center gap-2 text-sm font-bold">
                  <TrainFront size={17} className="text-forest" />
                  <Link
                    className="hover:underline"
                    href={`/trains/${leg.trainId}?date=${leg.serviceDay ?? localDay(leg.departureAt)}`}
                  >
                    Поїзд {leg.trainNumber}
                  </Link>
                </div>
                <TrainTimeline
                  leg={leg}
                  lastLeg={index === journey.legs.length - 1}
                />
                <div className="mt-2 text-[11px] text-muted">
                  Джерело:{" "}
                  {leg.sourceUrl ? (
                    <a
                      href={leg.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {leg.sourceName}
                    </a>
                  ) : (
                    leg.sourceName
                  )}
                  {leg.checkedAt
                    ? ` · перевірено ${new Date(leg.checkedAt).toLocaleDateString("uk-UA")}`
                    : ""}
                </div>
                {index < journey.transferWaits.length && (
                  <div className="journey-connection">
                    <Clock3 size={16} />
                    <div>
                      {journey.legs[index + 1].boardingTransfer ? (
                        <>
                          <strong>
                            Пішки: {leg.toName} →{" "}
                            {journey.legs[index + 1].fromName}
                          </strong>
                          <p>
                            Перехід орієнтовно{" "}
                            {
                              journey.legs[index + 1].boardingTransfer!
                                .walkMinutes
                            }{" "}
                            хв. До наступного поїзда —{" "}
                            {prettyDuration(journey.transferWaits[index])} загалом, включно з
                            переходом.
                          </p>
                          <small>
                            Для стикування закладено щонайменше{" "}
                            {
                              journey.legs[index + 1].boardingTransfer!
                                .minimumMinutes
                            }{" "}
                            хв із запасом на посадку.
                          </small>
                        </>
                      ) : (
                        <>
                          <strong>Пересадка у {leg.toName}</strong>
                          <p>
                            До наступного поїзда —{" "}
                            {prettyDuration(journey.transferWaits[index])}.
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          {journey.warnings.length > 0 && (
            <div className="mt-4 space-y-2">
              {journey.warnings.map((w, i) => (
                <p
                  key={i}
                  className="flex items-start gap-2 text-xs text-[#94672D]"
                >
                  <CircleAlert size={14} className="shrink-0 mt-0.5" />
                  {w}
                </p>
              ))}
            </div>
          )}
          {showActions && (
            <div className="flex gap-2 flex-wrap mt-5">
              <button
                type="button"
                onClick={favorite}
                className="btn btn-light text-xs !py-2.5"
              >
                <Heart size={15} /> Зберегти
              </button>
              <CsvDownload
                href={csvUrl}
                label="CSV маршруту"
                className="btn btn-light text-xs !py-2.5"
              />
              <button
                type="button"
                onClick={share}
                className="btn btn-light text-xs !py-2.5"
              >
                <Share2 size={15} /> Поділитися
              </button>
            </div>
          )}
          {feedback && (
            <div role="status" className="text-xs text-forest mt-2">
              {feedback}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
