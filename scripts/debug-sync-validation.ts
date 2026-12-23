import { readFileSync } from 'node:fs';
import { validateSnapshot, calendarMask } from '../lib/timetable-sync-policy';
const d = JSON.parse(readFileSync('data/official-candidate.json', 'utf8'));
try {
  validateSnapshot(d);
  console.log({ valid: true, trains: d.trains.length, coordinates: d.coordinates?.length });
} catch (e) {
  console.log({ valid: false, error: (e as Error).message });
}
const names = [...new Set(d.trains.map((t: { calendarText: string }) => t.calendarText))];
console.log({ calendars: names });
