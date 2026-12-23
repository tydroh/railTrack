// Explicit interchange links only. Never merge all stations in a city.
// Walking time is a planning estimate, not a published train time.
export const STATION_TRANSFERS = [
  { fromId: 'uz-station-3740', toId: 'uz-station-5001', walkMinutes: 15, minimumMinutes: 25 },
  { fromId: 'uz-station-5001', toId: 'uz-station-3740', walkMinutes: 15, minimumMinutes: 25 },
] as const;
export function interchange(fromId: string, toId: string) {
  return STATION_TRANSFERS.find((x) => x.fromId === fromId && x.toId === toId);
}
export function minimumConnectionMinutes(fromId: string, toId: string) {
  return fromId === toId ? 8 : (interchange(fromId, toId)?.minimumMinutes ?? Infinity);
}
export type WalkingTransfer = {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  walkMinutes: number;
  minimumMinutes: number;
};
