import type { ServiceLookupRow } from '@/lib/service-lookup';
export function groupServiceRows(rows: ServiceLookupRow[]) {
  const groups = new Map<string, ServiceLookupRow[]>();
  for (const row of rows) {
    const key = JSON.stringify([
      row.scheduleId ?? row.trainId,
      row.serviceDay,
      row.startsOn,
      row.endsOn,
    ]);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.values()];
}
