import type { RouteNotice } from '@/lib/route-notices';
export type ChangeFilters = { query: string; kind: string; date: string };
function normalize(s: string) {
  return s.toLocaleLowerCase('uk-UA').replace(/[’ʼ]/g, "'").replace(/\s+/g, ' ').trim();
}
export function filterChanges(notices: RouteNotice[], filters: ChangeFilters) {
  const words = normalize(filters.query).split(' ').filter(Boolean);
  return notices.filter((n) => {
    if (
      filters.kind !== 'all' &&
      (n.kind ?? (n.id.startsWith('version-') ? 'SCHEDULE' : 'INFO')) !== filters.kind
    )
      return false;
    if (
      filters.date &&
      ((n.startsOn && n.startsOn > filters.date) || (n.endsOn && n.endsOn < filters.date))
    )
      return false;
    const text = normalize(
      [
        n.title,
        n.description,
        n.trainNumber,
        n.routeName,
        ...(n.routeStations ?? []),
        ...(n.affectedStations ?? []).map((s) => s.name),
        ...(n.fullRoute ?? []).map((s) => s.name),
      ]
        .filter(Boolean)
        .join(' '),
    );
    return words.every((w) => text.includes(w));
  });
}
