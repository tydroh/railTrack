import { saveDelayObservation, readDelayHistory } from '@/lib/delay-history';
import { localDay, kyivTime } from '@/lib/dates';
import { DELAY_URL, type DelayRecord, type DelayFeed, type DelayStop } from '@/lib/delay-types';
function text(s: string) {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}
export function parseDelays(html: string, now = Date.now()): DelayFeed {
  const checkedAt = new Date(now).toISOString();
  const day = localDay(now);
  const update = text(
    html.match(/class="supply-main-last-update"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '',
  );
  const m = update.match(
    /(\d{1,2})\s+(січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)\s+(\d{2}):(\d{2})/,
  );
  const months = [
    'січня',
    'лютого',
    'березня',
    'квітня',
    'травня',
    'червня',
    'липня',
    'серпня',
    'вересня',
    'жовтня',
    'листопада',
    'грудня',
  ];
  let stamp: number | null = null;
  if (m) {
    const year = +new Intl.DateTimeFormat('en', {
      timeZone: 'Europe/Kyiv',
      year: 'numeric',
    }).format(new Date(now));
    const candidates = [year - 1, year, year + 1].map((y) =>
      kyivTime(
        `${y}-${String(months.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`,
        +m[3] * 60 + +m[4],
      ),
    );
    stamp = candidates.sort((a, b) => Math.abs(now - a) - Math.abs(now - b))[0];
  }
  const records: DelayRecord[] = [];
  const mainRows = [...html.matchAll(/<tr\b[^>]*class="delay-row\s[^\"]*"[^>]*>([\s\S]*?)<\/tr>/g)];
  for (const [rowIndex, row] of mainRows.entries()) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((x) => text(x[1]));
    if (cells.length !== 8) throw new Error('Changed delay table');
    const number = text(
      row[1].match(/class="js-delay-train-number"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '',
    );
    const origin = text(
      row[1].match(/class="supply-table-connections__from"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '',
    )
      .replace(/→/g, '')
      .trim();
    const destination = text(
      row[1].match(/class="supply-table-connections__to"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '',
    );
    const delay = cells[2].match(/^\+(\d+):(\d{2})$/);
    if (!number || !origin || !destination || !delay || +delay[2] > 59) continue;
    // A dated row belongs to its stated departure day; never relabel yesterday's service.
    const date = cells[0].match(/\b(\d{2})\.(\d{2})\b/);
    const publishedDay = stamp === null ? day : localDay(stamp);
    let serviceDay = date ? `${publishedDay.slice(0, 4)}-${date[2]}-${date[1]}` : publishedDay;
    if (date) {
      const delta =
        new Date(serviceDay + 'T12:00:00Z').getTime() -
        new Date(publishedDay + 'T12:00:00Z').getTime();
      if (delta > 180 * 86400000)
        serviceDay = String(+publishedDay.slice(0, 4) - 1) + serviceDay.slice(4);
      if (delta < -180 * 86400000)
        serviceDay = String(+publishedDay.slice(0, 4) + 1) + serviceDay.slice(4);
    }
    const details = html.slice(
      (row.index ?? 0) + row[0].length,
      mainRows[rowIndex + 1]?.index ?? html.length,
    );
    const stops: DelayStop[] = [];
    for (const detail of details.matchAll(
      /<tr\b[^>]*class="delay-row__detail\s[^\"]*"[^>]*>([\s\S]*?)<\/tr>/g,
    )) {
      const field = (name: string) =>
        text(
          detail[1].match(new RegExp('class="' + name + '"[^>]*>([\\s\\S]*?)<\\/td>'))?.[1] ?? '',
        );
      const name = field('delay-detail__station');
      if (!name) continue;
      const clock = field('delay-detail__dev').match(/^\+(\d+):(\d{2})$/);
      const minutes = clock && +clock[2] < 60 ? +clock[1] * 60 + +clock[2] : null;
      stops.push({
        name,
        minutes,
        forecast: field('delay-detail__fc'),
        planned: field('delay-detail__sched'),
        passed: /delay-row__detail--passed(?:\s|["'])/.test(detail[0]),
      });
    }
    records.push({
      number,
      origin,
      destination,
      minutes: +delay[1] * 60 + +delay[2],
      forecast: cells[3],
      planned: cells[4],
      status: cells[5],
      serviceDay,
      stops,
    });
  }
  if (!html.includes('supply-table') || !m) throw new Error('Unrecognized delay page');
  const fresh = stamp !== null && now - stamp >= -120000 && now - stamp <= 10 * 60000;
  return {
    available: true,
    fresh,
    checkedAt,
    updatedAt: stamp === null ? null : new Date(stamp).toISOString(),
    sourceUrl: DELAY_URL,
    records,
    message: fresh
      ? 'Останні опубліковані повідомлення УЗ'
      : 'Джерело доступне. Час його останньої публікації вказано нижче; новішого підтвердження руху немає.',
  };
}
let cached: { at: number; value: DelayFeed } | undefined;
let pending: Promise<DelayFeed> | undefined;
async function fetchDelays(): Promise<DelayFeed> {
  if (cached && Date.now() - cached.at < 29000) return cached.value;
  if (pending) return pending;
  pending = (async () => {
    let value: DelayFeed;
    try {
      const response = await fetch(DELAY_URL, {
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
        headers: { 'User-Agent': 'RailTrackUA/1.0', 'Cache-Control': 'no-cache' },
      });
      if (!response.ok) throw new Error('Source unavailable');
      value = parseDelays(await response.text());
    } catch {
      value = {
        available: false,
        fresh: false,
        checkedAt: new Date().toISOString(),
        updatedAt: null,
        sourceUrl: DELAY_URL,
        records: [],
        message: 'Не вдалося отримати сторінку УЗ. Збережена історія нижче залишається доступною.',
      };
    }
    cached = { at: Date.now(), value };
    return value;
  })();
  try {
    return await pending;
  } finally {
    pending = undefined;
  }
}

export async function getDelays({ persist = false } = {}): Promise<DelayFeed> {
  const value = await fetchDelays();
  try {
    if (persist) await saveDelayObservation(value);
    return { ...value, history: await readDelayHistory() };
  } catch {
    console.warn('Delay history storage temporarily unavailable');
    return {
      ...value,
      history: {
        available: false,
        startedAt: null,
        observedDays: 0,
        observedDays7: 0,
        snapshots: 0,
        lastPollAt: null,
        profiles: [],
      },
    };
  }
}
