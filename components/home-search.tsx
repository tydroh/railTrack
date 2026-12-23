"use client";

import Form from "next/form";
import { useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { History, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LookupInput } from "./lookup-input";
import { SearchForm } from "./search-form";
import { SearchModes } from "./search-modes";

type RecentSearch = { label: string; href: string; key: string };
function LookupSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary search-submit">
      <Search size={18} /> {pending ? "Шукаємо…" : "Знайти"}
    </button>
  );
}
const historyKey = "railtrack.recent-searches";

function readHistory(): RecentSearch[] {
  try {
    const entries: unknown = JSON.parse(
      localStorage.getItem(historyKey) ?? "[]",
    );
    if (!Array.isArray(entries)) return [];
    return entries
      .filter(
        (entry) =>
          entry &&
          typeof entry.label === "string" &&
          typeof entry.key === "string" &&
          typeof entry.href === "string" &&
          /^(\/search\?|\/\?mode=(station|train)&)/.test(entry.href),
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function HomeSearchResults({
  mode,
  query,
  children,
}: {
  mode: string;
  query: string;
  children: React.ReactNode;
}) {
  const params = useSearchParams();
  return params.get("mode") === mode &&
    params.get("q")?.trim().slice(0, 120) === query
    ? children
    : null;
}

export function HomeSearch({
  date,
  query,
  stationId,
}: {
  date: string;
  query: string;
  stationId?: string;
}) {
  const params = useSearchParams();
  const selected = params.get("mode");
  const mode =
    selected === "station" || selected === "train" ? selected : "route";
  const [tripDate, setTripDate] = useState(date);

  return (
    <div className="photo-hero-search">
      <SearchModes
        compact
        home
        active={mode}
        onModeChange={(next) => {
          if (next !== mode)
            window.history.pushState(
              null,
              "",
              next === "route" ? "/" : "/?mode=" + next,
            );
        }}
      />
      <div hidden={mode !== "route"}>
        <SearchForm compact onSearch={remember} />
      </div>
      {mode !== "route" && (
        <Form
          action="/"
          className="surface search-panel"
          onSubmit={(event) => {
            const data = new FormData(event.currentTarget);
            const value = String(data.get("q") ?? "").trim();
            if (!value) return;
            const search = new URLSearchParams({
              mode,
              q: value,
              date: tripDate,
            });
            const id = data.get("stationId");
            if (typeof id === "string" && id) search.set("stationId", id);
            remember(
              mode === "train" ? `Поїзд № ${value}` : value,
              "/?" + search,
              mode + ":" + (id || value.toLowerCase()),
            );
          }}
        >
          <input type="hidden" name="mode" value={mode} />
          <div className="home-lookup-grid">
            <div className="lookup-query">
              <span className="small-label">
                {mode === "station"
                  ? "Станція або населений пункт"
                  : "Номер поїзда"}
              </span>
              <LookupInput
                key={mode + ":" + (params.has("q") ? query : "")}
                mode={mode}
                initial={params.has("q") ? query : ""}
                initialStationId={
                  params.get("stationId") ??
                  (params.has("q") ? stationId : undefined)
                }
              />
            </div>
            <label>
              <span className="small-label">Дата поїздки</span>
              <input
                className="field"
                name="date"
                type="date"
                required
                value={tripDate}
                onChange={(event) => setTripDate(event.target.value)}
              />
            </label>
            <LookupSubmit />
          </div>
        </Form>
      )}
    </div>
  );
}

function remember(label: string, href: string, key: string) {
  const next = [
    { label, href, key },
    ...readHistory().filter((entry) => entry.key !== key),
  ].slice(0, 5);
  try {
    localStorage.setItem(historyKey, JSON.stringify(next));
  } catch {
    // Storage can be blocked by the browser.
  }
  window.dispatchEvent(
    new CustomEvent<RecentSearch[]>(historyKey, { detail: next }),
  );
}

export function RecentSearches() {
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  useEffect(() => {
    const update = (event: Event) =>
      setRecent((event as CustomEvent<RecentSearch[]>).detail);
    const reload = () => setRecent(readHistory());
    reload();
    window.addEventListener(historyKey, update);
    window.addEventListener("pageshow", reload);
    return () => {
      window.removeEventListener(historyKey, update);
      window.removeEventListener("pageshow", reload);
    };
  }, []);

  if (!recent.length) return null;
  return (
    <section className="surface p-5">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <History size={16} aria-hidden="true" /> Останні пошуки
      </h2>
      <div className="flex flex-wrap gap-2">
        {recent.map(({ key, label, href }) => (
          <Link
            key={key}
            href={href}
            prefetch={false}
            onClick={() => remember(label, href, key)}
            className="rounded-lg border border-line px-3 py-2 text-sm text-forest hover:bg-moss"
          >
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}
