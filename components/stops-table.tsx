import Link from 'next/link';
export type StopTableRow = {
  key: string;
  sequence: number;
  name: string;
  slug: string;
  arrival: string;
  departure: string;
  dwell: number | null;
  distanceKm: number | null;
  deltaKm: number | null;
  note?: string;
  outside?: boolean;
  emphasis?: boolean;
};
const km = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });
export function StopsTable({ rows }: { rows: StopTableRow[] }) {
  return (
    <div className="stops-sheet">
      <p className="stops-scroll-hint">Прокрутіть таблицю вбік, щоб побачити всі колонки →</p>
      <div
        className="stops-table-scroll"
        role="region"
        aria-label="Зупинки та час руху поїзда"
        tabIndex={0}
      >
        <table className="stops-table">
          <caption className="sr-only">Повний розклад зупинок поїзда</caption>
          <thead>
            <tr>
              <th className="stop-rail-cell" scope="col">
                <span className="sr-only">Маршрут</span>
              </th>
              <th className="stop-station" scope="col">
                Станція
              </th>
              <th scope="col">Прибуття</th>
              <th scope="col">Відправлення</th>
              <th scope="col">
                Стоянка<span>хв</span>
              </th>
              <th scope="col" title="Від початкової станції поїзда">
                Від початку<span>км*</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.key}
                className={`${r.outside ? 'stop-outside' : ''} ${r.emphasis ? 'stop-emphasis' : ''}`}
              >
                <td className="stop-rail-cell">
                  <span className="stop-rail-line" aria-hidden="true" />
                  <span className="stop-rail-dot" aria-hidden="true" />
                </td>
                <th className="stop-station" scope="row">
                  <Link href={'/stations/' + r.slug}>{r.name}</Link>
                  {r.note && <small>{r.note}</small>}
                </th>
                <td className="stop-clock">{r.arrival}</td>
                <td className="stop-clock">{r.departure}</td>
                <td className="stop-dwell">{r.dwell === null ? '—' : r.dwell}</td>
                <td className="stop-distance">{km(r.distanceKm)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="stops-table-note">
        * Кілометри від початкової станції поїзда за даними джерела; можуть бути приблизними. «—» —
        даних немає.
      </p>
    </div>
  );
}
