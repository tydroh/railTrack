"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Ref } from "react";
import { MapPin, Search, X } from "lucide-react";
export type StationOption = {
  id: string;
  name: string;
  code: string;
  aliases?: string;
  slug: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
};
let stationsCache: StationOption[] | null = null;
export function StationPicker({
  value,
  onChange,
  onSelect,
  inputRef,
  placeholder = "Оберіть станцію",
  label,
  disabled = false,
}: {
  value: string;
  onChange: (id: string) => void;
  onSelect?: (station: StationOption) => void;
  inputRef?: Ref<HTMLInputElement>;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
}) {
  const [stations, setStations] = useState<StationOption[]>(
    stationsCache ?? [],
  );
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stationsCache) return;
    fetch("/api/stations")
      .then((r) => r.json())
      .then((data) => {
        stationsCache = data.stations;
        setStations(data.stations ?? []);
      })
      .catch(() => {});
  }, []);
  const selected = stations.find((s) => s.id === value);
  useEffect(() => {
    if (selected && !open) setInput(selected.name);
  }, [selected?.name, open]);
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);
  const options = useMemo(() => {
    const q = input.trim().toLocaleLowerCase("uk-UA");
    if (!q) return stations.slice(0, 25);
    return stations
      .map((s) => {
        const name = s.name.toLocaleLowerCase("uk-UA"),
          aliases = (s.aliases ?? "").toLocaleLowerCase("uk-UA");
        const score = name.startsWith(q)
          ? 0
          : name.includes(q)
            ? 1
            : aliases.includes(q)
              ? 2
              : s.code.toLowerCase().includes(q)
                ? 3
                : 99;
        return { station: s, score };
      })
      .filter((x) => x.score < 99)
      .sort(
        (a, b) =>
          a.score - b.score ||
          a.station.name.localeCompare(b.station.name, "uk-UA"),
      )
      .slice(0, 25)
      .map((x) => x.station);
  }, [stations, input]);
  useEffect(() => {
    if (open && activeIndex >= 0)
      document
        .getElementById(`${listId}-option-${activeIndex}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, listId]);
  function choose(station: StationOption) {
    onChange(station.id);
    setInput(station.name);
    setOpen(false);
    setActiveIndex(-1);
    onSelect?.(station);
  }

  return (
    <div className="relative min-w-0" ref={ref}>
      {label && (
        <label htmlFor={listId + "-input"} className="small-label">
          {label}
        </label>
      )}
      <div className="relative">
        <MapPin
          size={19}
          className="absolute left-3.5 top-[15px] text-sage pointer-events-none"
        />
        <input
          id={listId + "-input"}
          ref={inputRef}
          className="field !pl-11 !pr-10"
          value={open ? input : (selected?.name ?? input)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          aria-label={label ?? placeholder}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-activedescendant={
            open && activeIndex >= 0 && activeIndex < options.length
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          onFocus={() => {
            setInput("");
            setActiveIndex(-1);
            setOpen(true);
          }}
          onBlur={(e) => {
            if (!ref.current?.contains(e.relatedTarget as Node | null))
              setOpen(false);
          }}
          onChange={(e) => {
            setInput(e.target.value);
            setActiveIndex(-1);
            onChange("");
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              if (!options.length) return;
              setActiveIndex((index) =>
                !open || index < 0
                  ? e.key === "ArrowDown"
                    ? 0
                    : options.length - 1
                  : Math.max(
                      0,
                      Math.min(
                        options.length - 1,
                        index + (e.key === "ArrowDown" ? 1 : -1),
                      ),
                    ),
              );
              return;
            }
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              setActiveIndex(-1);
              return;
            }
            if (
              open &&
              (e.key === "Home" || e.key === "End") &&
              options.length
            ) {
              e.preventDefault();
              setActiveIndex(e.key === "Home" ? 0 : options.length - 1);
              return;
            }
            if (e.key === "Enter" && open && options.length) {
              e.preventDefault();
              choose(
                options[
                  activeIndex >= 0 && activeIndex < options.length
                    ? activeIndex
                    : 0
                ],
              );
            }
          }}
        />
        {value && (
          <button
            aria-label="Очистити станцію"
            onClick={() => {
              onChange("");
              setInput("");
              setActiveIndex(-1);
              setOpen(true);
            }}
            type="button"
            className="absolute right-2.5 top-2.5 p-1.5 text-muted"
          >
            <X size={16} />
          </button>
        )}
      </div>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={label ?? placeholder}
          className="absolute z-50 top-[calc(100%+6px)] left-0 right-0 max-h-72 overflow-y-auto rounded-xl border border-line bg-white shadow-xl p-1.5"
        >
          {options.length ? (
            options.map((s, index) => (
              <button
                id={`${listId}-option-${index}`}
                role="option"
                tabIndex={-1}
                aria-selected={activeIndex === index}
                key={s.id}
                type="button"
                className={`w-full text-left px-3 py-2.5 hover:bg-moss rounded-lg flex justify-between items-center gap-2 ${activeIndex === index ? "bg-moss text-forest ring-1 ring-inset ring-blue-200" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
              >
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="text-[11px] text-muted">
                  {s.region.split(" » ").find((x) => x.includes("область")) ??
                    s.region}
                </span>
              </button>
            ))
          ) : (
            <div className="text-muted text-sm px-3 py-4">
              Станції не знайдено. Спробуйте іншу назву.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
