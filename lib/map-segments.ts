export type GeoStop = {
  stationId: string;
  name: string;
  sequence: number;
  latitude: number | null;
  longitude: number | null;
};
export function mapSegments(points: GeoStop[], from = -Infinity, to = Infinity) {
  const out: { positions: [number, number][]; selected: boolean }[] = [];
  let group: (typeof out)[number] | undefined;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i],
      b = points[i + 1];
    if (
      a.latitude === null ||
      a.longitude === null ||
      b.latitude === null ||
      b.longitude === null
    ) {
      group = undefined;
      continue;
    }
    const selected = a.sequence >= from && b.sequence <= to;
    if (!group || group.selected !== selected) {
      group = {
        positions: [
          [a.latitude, a.longitude],
          [b.latitude, b.longitude],
        ],
        selected,
      };
      out.push(group);
    } else group.positions.push([b.latitude, b.longitude]);
  }
  return out;
}
