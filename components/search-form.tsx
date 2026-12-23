"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Search, SlidersHorizontal } from "lucide-react";
import { StationPicker } from "@/components/station-picker";
import { todayKyiv, shiftDay } from "@/lib/dates";
import type { SearchQuery } from "@/lib/validation";
export function SearchForm({
  initial = {},
  compact = false,
  onSearch,
}: {
  initial?: Partial<SearchQuery>;
  compact?: boolean;
  onSearch?: (label: string, href: string, key: string) => void;
}) {
  const router = useRouter(),
    today = todayKyiv(),
    errorRef = useRef<HTMLParagraphElement>(null);
  const destinationInput = useRef<HTMLInputElement>(null);
  const stationNames = useRef(new Map<string, string>());
  const [from, setFrom] = useState(initial.from ?? ""),
    [to, setTo] = useState(initial.to ?? "");
  const [date, setDate] = useState(initial.date ?? today),
    [time, setTime] = useState(initial.time ?? "00:00");
  const [mode, setMode] = useState<"depart" | "arrive">(
    initial.mode ?? "depart",
  );
  const [sort, setSort] = useState<"earliest" | "fastest" | "fewest">(
    initial.sort ?? "earliest",
  );
  const scope = "date";
  const [transferMode, setTransferMode] = useState<"any" | "only">(
    initial.transferMode ?? "any",
  );
  const [maxWaitMinutes, setMaxWaitMinutes] = useState(
    initial.maxWaitMinutes ?? 480,
  );
  const [maxTransfers, setMaxTransfers] = useState(initial.maxTransfers ?? 0),
    [error, setError] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) {
      setError("Оберіть обидві станції зі списку.");
      return;
    }
    if (from === to) {
      setError("Початкова та кінцева станції повинні відрізнятися.");
      return;
    }
    setError("");
    const href =
      "/search?" +
      new URLSearchParams({
        from,
        to,
        date,
        time,
        mode,
        sort,
        maxTransfers: String(maxTransfers),
        maxWaitMinutes: String(maxWaitMinutes),
        transferMode,
        scope,
      });
    const origin = stationNames.current.get(from);
    const destination = stationNames.current.get(to);
    if (origin && destination)
      onSearch?.(`${origin} → ${destination}`, href, `route:${from}:${to}`);
    router.push(href);
  }
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  const transferValue =
    maxTransfers === 0
      ? "direct"
      : transferMode === "only"
        ? "only"
        : maxTransfers === 1
          ? "one"
          : "any";
  return (
    <form onSubmit={submit} className="surface search-panel">
      <div className="search-panel-top">
        <h2>Куди вирушаємо?</h2>
        <span>Приміські поїзди</span>
      </div>
      <div className="search-station-grid">
        <StationPicker
          value={from}
          onChange={setFrom}
          onSelect={(station) => {
            stationNames.current.set(station.id, station.name);
            destinationInput.current?.focus();
          }}
          label="Звідки"
          placeholder="Станція відправлення"
        />
        <button
          className="search-swap"
          type="button"
          aria-label="Поміняти станції місцями"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        >
          <ArrowLeftRight size={19} />
        </button>
        <StationPicker
          value={to}
          onChange={setTo}
          inputRef={destinationInput}
          onSelect={(station) => {
            stationNames.current.set(station.id, station.name);
          }}
          label="Куди"
          placeholder="Станція прибуття"
        />
      </div>
      <div className="search-date-row">
        <div className="search-date-field">
          <label
            htmlFor={compact ? "home-trip-date" : "trip-date"}
            className="small-label"
          >
            Дата поїздки
          </label>
          <div className="search-date-control">
            <input
              id={compact ? "home-trip-date" : "trip-date"}
              className="field"
              aria-label="Дата поїздки"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <div
              className="search-date-shortcuts"
              role="group"
              aria-label="Швидкий вибір дня"
            >
              <button
                type="button"
                onClick={() => setDate(today)}
                aria-pressed={date === today}
              >
                Сьогодні
              </button>
              <button
                type="button"
                onClick={() => setDate(shiftDay(today, 1))}
                aria-pressed={date === shiftDay(today, 1)}
              >
                Завтра
              </button>
            </div>
          </div>
        </div>
        <button type="submit" className="btn btn-primary search-submit">
          <Search size={18} /> Знайти поїзд
        </button>
      </div>
      {!compact && (
        <details className="search-extra">
          <summary>
            <SlidersHorizontal size={15} /> Час і пересадки
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            <label>
              <span className="small-label">Час</span>
              <input
                className="field"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label>
              <span className="small-label">Режим пошуку</span>
              <select
                className="field"
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
              >
                <option value="depart">Вирушити після</option>
                <option value="arrive">Прибути до</option>
              </select>
            </label>
            <label>
              <span className="small-label">Пересадки</span>
              <select
                className="field"
                value={transferValue}
                onChange={(e) => {
                  const v = e.target.value;
                  setMaxTransfers(v === "direct" ? 0 : v === "one" ? 1 : 2);
                  setTransferMode(v === "only" ? "only" : "any");
                }}
              >
                <option value="direct">Без пересадок</option>
                <option value="only">Лише з пересадками</option>
                <option value="one">До 1 пересадки</option>
                <option value="any">Усі варіанти (до 2)</option>
              </select>
            </label>
            <label>
              <span className="small-label">Очікування пересадки</span>
              <select
                className="field"
                value={maxWaitMinutes}
                onChange={(e) => setMaxWaitMinutes(+e.target.value)}
              >
                <option value={60}>До 1 години</option>
                <option value={180}>До 3 годин</option>
                <option value={360}>До 6 годин</option>
                <option value={480}>До 8 годин</option>
                <option value={720}>До 12 годин</option>
              </select>
            </label>
            <label>
              <span className="small-label">Сортування</span>
              <select
                className="field"
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
              >
                <option value="earliest">За часом</option>
                <option value="fastest">Найшвидші</option>
                <option value="fewest">Менше пересадок</option>
              </select>
            </label>
          </div>
        </details>
      )}
      {error && (
        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="search-error text-danger text-sm mt-3"
        >
          {error}
        </p>
      )}
    </form>
  );
}
