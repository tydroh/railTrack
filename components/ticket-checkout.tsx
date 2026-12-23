"use client";

import { useId, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Minus, Plus, Ticket } from "lucide-react";
import { formatDateUa, localClock } from "@/lib/dates";

const ticketTypes = [
  "Повний квиток",
  "Дитячий квиток",
  "Студентський квиток",
  "Квиток на улюбленця",
  "Квиток на велосипед",
  "Квиток на багаж",
] as const;
// Add-on estimates follow the prices shown in the UZ suburban checkout.
const fareMultipliers = [1, 0.75, 0.5, 0.5, 0.5, 1] as const;
const fareBands = [
  [50, 30],
  [90, 55],
  [130, 75],
  [170, 95],
  [250, 115],
  [Infinity, 150],
];
const currency = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "UAH",
});

export function TicketCheckout({
  from,
  to,
  day,
  departureAt,
  number,
  sections,
}: {
  from: string;
  to: string;
  day: string;
  departureAt: number;
  number: string;
  sections: { from: string; to: string; number: string; regional?: boolean; distance: number | null }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [counts, setCounts] = useState([1, 0, 0, 0, 0, 0]);
  const [returnTrip, setReturnTrip] = useState(false);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const passengerCount = counts.slice(0, 3).reduce((sum, count) => sum + count, 0);

  const sectionFares = sections.map(({ distance, regional }) =>
    regional || distance === null
      ? undefined
      : fareBands.find(([limit]) => distance <= limit)?.[1],
  );
  const partial = sectionFares.some((price) => price === undefined);
  const fare = sectionFares.some((price) => price !== undefined)
    ? sectionFares.reduce<number>((sum, price) => sum + (price ?? 0), 0)
    : undefined;
  const fares = fare === undefined ? [] : fareMultipliers.map((multiplier) => fare * multiplier);
  const returnEstimate = fare === undefined
    ? null
    : fares.slice(0, 3).reduce((sum, price, index) => sum + price * counts[index], 0);
  const estimate = returnEstimate === null
    ? null
    : fares.reduce((sum, price, index) => sum + price * counts[index], 0)
      + (returnTrip ? returnEstimate : 0);

  function changeCount(index: number, delta: number) {
    setCounts((current) =>
      current.map((count, i) =>
        i === index ? Math.max(0, Math.min(9, count + delta)) : count,
      ),
    );
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-light text-sm"
        onClick={() => dialog.current?.showModal()}
      >
        <Ticket size={16} aria-hidden="true" /> Дізнатися ціну
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="m-auto w-[calc(100%-2rem)] max-w-[720px] max-h-[88dvh] overflow-y-auto rounded-2xl border border-line bg-white p-0 text-ink shadow-xl backdrop:bg-slate-950/45"
      >
        <header className="sticky top-0 z-10 border-b border-line bg-white px-12 py-3 text-center">
          <div className="mb-1">
            <h2 id={title} className="text-xs font-medium text-muted">
              Вартість проїзду
            </h2>
            <button
              type="button"
              aria-label="Закрити"
              className="absolute left-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-forest hover:bg-white"
              onClick={() => dialog.current?.close()}
            >
              <ArrowLeft size={20} />
            </button>
          </div>
          <p className="text-base font-semibold leading-snug">
            {from} → {to}
          </p>
          <p className="mt-1 flex flex-col items-center gap-0.5 text-xs text-muted sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-1">
            <span>{formatDateUa(day)}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <strong className="text-ink">{localClock(departureAt)}</strong>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span>№ {number}</span>
          </p>
        </header>
        <div className="md:grid md:min-h-[410px] md:grid-cols-[minmax(0,1fr)_270px]">
          <div className="space-y-3 bg-[#f6f8fc] p-4 md:p-6">
            {[ticketTypes.slice(0, 3), ticketTypes.slice(3)].map(
              (group, groupIndex) => {
                const rows = (
                  <ul
                    key={group[0]}
                    className={
                      groupIndex
                        ? "divide-y divide-line border-t border-line px-4 empty:hidden"
                        : "surface divide-y divide-line px-4 empty:hidden"
                    }
                  >
                    {group.map((label, offset) => {
                      const index = groupIndex * 3 + offset;
                      return (
                        <li
                          key={label}
                          className="flex min-h-16 items-center justify-between gap-3 py-2"
                        >
                          <span className="text-sm font-semibold">
                            {label}
                            {fares[index] !== undefined && (
                              <small className="block text-xs font-normal text-muted">
                                {currency.format(fares[index])}{partial && " за відомі ділянки"}
                              </small>
                            )}
                            {index === 2 && counts[2] > 0 && (
                              <small className="block text-xs font-normal text-muted">
                                Потрібна перевірка документа
                              </small>
                            )}
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {counts[index] > 0 && (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Зменшити кількість: ${label}`}
                                  onClick={() => changeCount(index, -1)}
                                  className="btn btn-soft size-8 !min-h-0 !rounded-full !p-0"
                                >
                                  <Minus size={14} aria-hidden="true" />
                                </button>
                                <span
                                  className="w-4 text-center tabular-nums"
                                  aria-live="polite"
                                >
                                  {counts[index]}
                                </span>
                              </>
                            )}
                            <button
                              type="button"
                              aria-label={`Збільшити кількість: ${label}`}
                              disabled={counts[index] >= 9}
                              onClick={() => changeCount(index, 1)}
                              className="btn btn-soft size-8 !min-h-0 !rounded-full !p-0"
                            >
                              <Plus size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                );
                if (!groupIndex)
                  return (
                    <div key={group[0]} className="space-y-3">
                      {rows}
                      <label className="surface flex min-h-14 items-center gap-3 px-4 py-2 text-sm">
                        <input
                          className="size-5 shrink-0 accent-[#1754d1]"
                          type="checkbox"
                          checked={returnTrip}
                          onChange={(event) =>
                            setReturnTrip(event.target.checked)
                          }
                        />
                        <span className="flex-1">
                          <strong className="block font-medium">
                            Зворотний квиток
                          </strong>
                          <span className="text-xs text-muted">
                            {to} → {from}
                          </span>
                        </span>
                        {returnEstimate !== null && passengerCount > 0 && (
                          <span className="shrink-0 font-semibold">{currency.format(returnEstimate)}</span>
                        )}
                      </label>
                    </div>
                  );
                const selected = counts
                  .slice(3)
                  .reduce((sum, count) => sum + count, 0);
                return (
                  <details key={group[0]} className="surface group">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                      <span>
                        Улюбленець, велосипед або багаж
                        {selected > 0 && ` · ${selected}`}
                      </span>
                      <ChevronDown
                        size={16}
                        className="shrink-0 text-muted group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    {rows}
                  </details>
                );
              },
            )}
          </div>
          <footer className="space-y-3 border-t border-line bg-[#f6f8fc] p-4 md:flex md:flex-col md:border-l md:border-t-0 md:p-5">
            <h3 className="hidden text-base font-semibold md:block">
              Розрахунок вартості
            </h3>
            {(sections.length > 1 || partial) && (
              <ul className="divide-y divide-line rounded-xl border border-line bg-white px-3 text-xs">
                {sections.map((section, index) => {
                  const baseFare = sectionFares[index];
                  const selectedFare = baseFare === undefined
                    ? undefined
                    : fareMultipliers.reduce(
                        (sum, multiplier, ticket) => sum + baseFare * multiplier * counts[ticket],
                        0,
                      );
                  return (
                  <li key={index} className="space-y-1 py-2">
                    <div className="font-medium">{section.from} → {section.to}</div>
                    <div className="text-muted">
                      № {section.number}{section.regional && " · Регіональний поїзд"}
                    </div>
                    <div>
                      {baseFare === undefined || selectedFare === undefined
                        ? section.regional ? "Ціну уточнюйте в УЗ" : "Ціна невідома · немає відстані"
                        : total === 0
                          ? `Повний квиток · ${currency.format(baseFare)}`
                          : `Вибрані квитки${returnTrip ? " туди" : ""} · ${currency.format(selectedFare)}`}
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
            {partial && fare !== undefined && (
              <p className="text-xs text-muted">Підсумок охоплює лише ділянки з відомою ціною.</p>
            )}
            {total > 0 && (
              <ul className="divide-y divide-line rounded-xl border border-line bg-white px-3 text-xs">
                {ticketTypes.map(
                  (label, index) =>
                    counts[index] > 0 && (
                      <li
                        key={label}
                        className="flex justify-between gap-2 py-2"
                      >
                        <span>
                          {label} × {counts[index]}
                        </span>
                        <span className="shrink-0 text-muted">
                          {fares[index] !== undefined
                            ? currency.format(fares[index] * counts[index])
                            : "Тариф не відомий"}
                        </span>
                      </li>
                    ),
                )}
                {returnTrip && passengerCount > 0 && (
                  <li className="flex justify-between gap-2 py-2">
                    <span>Зворотні квитки × {passengerCount}</span>
                    <span className="shrink-0 text-muted">
                      {returnEstimate === null ? "Тариф не відомий" : currency.format(returnEstimate)}
                    </span>
                  </li>
                )}
              </ul>
            )}
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>
                Квитків: <strong>{total + (returnTrip ? passengerCount : 0)}</strong>
              </span>
              <strong>
                {total === 0
                  ? fare === undefined
                    ? "Вартість невідома"
                    : `${partial ? "Від " : ""}${currency.format(fare)} за повний квиток`
                  : estimate === null
                  ? "Повна вартість невідома"
                  : `${partial ? "Від " : ""}${currency.format(estimate)}`}
              </strong>
            </div>
            {counts[2] > 0 && (
              <p className="text-xs text-muted">
                Студентська пільга не підтверджена.
              </p>
            )}
            <p className="text-xs text-muted md:!mt-auto md:pt-3">
              Орієнтовний розрахунок ·{" "}
              <a
                className="underline"
                href="https://dp.uz.gov.ua/ukr/tarifu_pp1"
                target="_blank"
                rel="noreferrer"
              >
                Тарифні зони УЗ
              </a>
              . Зворотний проїзд оцінено за тарифом поїздки туди.
            </p>
          </footer>
        </div>
      </dialog>
    </>
  );
}
