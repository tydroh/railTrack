import { groupServiceRows } from '@/lib/service-groups';
import { ChangeMarker } from '@/components/change-marker';
import Link from 'next/link';
import type { ServiceLookupRow } from '@/lib/service-lookup';
function date(s: string) {
  return s.split('-').reverse().join('.');
}
export function ServiceTable({
  rows,
  showStation = false,
  allDays = false,
}: {
  rows: ServiceLookupRow[];
  showStation?: boolean;
  allDays?: boolean;
}) {
  const groups = showStation ? groupServiceRows(rows) : rows.map((row) => [row]);
  return (
    <div className="surface service-table-panel">
      <div className="service-table-summary">
        <strong>
          {groups.length} {allDays ? 'записів розкладу' : 'рейсів на вибрану дату'}
          {showStation && rows.length > groups.length
            ? ` · ${rows.length} зупинок на знайдених станціях`
            : ''}
        </strong>
        <span>Натисніть номер або маршрут, щоб побачити всі зупинки</span>
      </div>
      {rows.length ? (
        <div className="service-table-scroll">
          <table className="service-table">
            <thead>
              <tr>
                <th>Поїзд</th>
                {showStation && <th>Станція</th>}
                <th>Повний маршрут</th>
                <th>Курсування</th>
                <th>Прибуття</th>
                <th>Відправлення</th>
                {allDays && <th>Період дії</th>}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group[0].key} className="service-train-group">
                {group.map((row, index) => (
                  <tr key={row.key}>
                    {index === 0 && (
                      <td rowSpan={group.length}>
                        <Link
                          className="service-number"
                          href={`/trains/${row.trainId}?date=${row.serviceDay}`}
                        >
                          № {row.number}
                        </Link>
                        <ChangeMarker
                          notices={[
                            ...new Map(
                              group.flatMap((r) => r.notices ?? []).map((n) => [n.id, n]),
                            ).values(),
                          ]}
                        />
                      </td>
                    )}
                    {showStation && (
                      <td>
                        <Link href={`/stations/${row.stationSlug}?date=${row.serviceDay}`}>
                          {row.stationName}
                        </Link>
                      </td>
                    )}
                    {index === 0 && (
                      <>
                        <td rowSpan={group.length}>
                          <Link
                            className="service-route"
                            href={`/trains/${row.trainId}?date=${row.serviceDay}`}
                          >
                            {row.title} ↗
                          </Link>
                        </td>
                        <td rowSpan={group.length}>
                          {row.canceled ? (
                            <strong className="text-danger">Скасовано цього дня</strong>
                          ) : (
                            row.calendar
                          )}
                        </td>
                      </>
                    )}
                    <td className="timeface">{row.arrival}</td>
                    <td className="timeface">{row.departure}</td>
                    {allDays && index === 0 && (
                      <td rowSpan={group.length} className="service-validity">
                        {date(row.startsOn)}
                        <br />— {date(row.endsOn)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted p-6">
          У наявних офіційних розкладах рейсів для цього запиту не знайдено. Спробуйте іншу дату або
          перегляньте опубліковані календарі.
        </p>
      )}
      <p className="service-table-note">
        Час за розкладом. «—» означає, що цей час у джерелі не вказаний.{' '}
        {allDays
          ? 'Показані опубліковані версії з чинним або майбутнім періодом дії.'
          : 'Враховано календарі, винятки й скасування, внесені до бази.'}
      </p>
    </div>
  );
}
