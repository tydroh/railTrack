'use client';
import { useEffect, useId, useRef, useState } from 'react';
type Suggestion = { id: string; value: string; label: string; detail: string };
export function LookupInput({
  mode,
  initial,
  initialStationId = '',
}: {
  mode: 'station' | 'train';
  initial: string;
  initialStationId?: string;
}) {
  const [selectedStationId, setSelectedStationId] = useState(initialStationId),
    [value, setValue] = useState(initial),
    [open, setOpen] = useState(false),
    [options, setOptions] = useState<Suggestion[]>([]),
    [active, setActive] = useState(-1),
    [loading, setLoading] = useState(false);
  const id = useId(),
    ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || !value.trim()) {
      setOptions([]);
      return;
    }
    const abort = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      fetch('/api/lookup-suggestions?' + new URLSearchParams({ mode, q: value }), {
        signal: abort.signal,
      })
        .then((r) => (r.ok ? r.json() : { suggestions: [] }))
        .then((data) => {
          if (!abort.signal.aborted) setOptions(data.suggestions ?? []);
        })
        .catch(() => {})
        .finally(() => {
          if (!abort.signal.aborted) setLoading(false);
        });
    }, 160);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [mode, value, open]);
  useEffect(() => {
    if (active >= 0)
      document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, id]);
  function choose(s: Suggestion) {
    setSelectedStationId(mode === 'station' ? s.id : '');
    setValue(s.value);
    setOpen(false);
    setActive(-1);
  }
  return (
    <div className="lookup-autocomplete" ref={ref}>
      {mode === 'station' && <input type="hidden" name="stationId" value={selectedStationId} />}
      <input
        className="field"
        name="q"
        role="combobox"
        aria-label={mode === 'station' ? 'Станція або населений пункт' : 'Номер поїзда'}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={open ? id : undefined}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        required
        minLength={mode === 'station' ? 2 : 1}
        placeholder={mode === 'station' ? 'Наприклад, Дрогобич' : 'Наприклад, 6131'}
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
        }}
        onChange={(e) => {
          setSelectedStationId('');
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
          setOptions([]);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape') {
            setOpen(false);
            setActive(-1);
            return;
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            if (options.length)
              setActive((i) =>
                i < 0
                  ? e.key === 'ArrowDown'
                    ? 0
                    : options.length - 1
                  : Math.max(0, Math.min(options.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))),
              );
            return;
          }
          if (open && e.key === 'Enter' && options.length) {
            e.preventDefault();
            choose(options[active >= 0 && active < options.length ? active : 0]);
          }
        }}
      />
      {open && value.trim() && (
        <div role="listbox" id={id} className="lookup-suggestions">
          {options.map((s, i) => (
            <button
              id={`${id}-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={active === i}
              className={active === i ? 'is-active' : ''}
              key={s.id}
              type="button"
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
            >
              <strong>{s.label}</strong>
              <span>{s.detail}</span>
            </button>
          ))}
          {!options.length && (
            <p>{loading ? 'Шукаємо підказки…' : 'Збігів у наявних даних не знайдено'}</p>
          )}
        </div>
      )}
    </div>
  );
}
