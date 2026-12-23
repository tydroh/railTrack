export type LocationStation = { name: string; aliases: string; region: string };
function normalized(s: string) {
  return s
    .toLocaleLowerCase('uk-UA')
    .replace(/[’`ʼ]/g, "'")
    .replace(/^з\.?\s*п\.?\s*/, '')
    .trim()
    .replace(/\s+([iі]{1,3})$/i, (_, n: string) => ' ' + n.length);
}
export function locationScore(station: LocationStation, query: string) {
  const q = normalized(query),
    name = normalized(station.name),
    aliases = normalized(station.aliases);
  if (!q) return 99;
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(q)) return 2;
  if (aliases.includes(q)) return 3;
  // Province names must not masquerade as a settlement. Use only explicit locality geography.
  const geo = station.region.split('»').map((s) => s.trim());
  const town = geo.length > 1 ? geo.at(-1)! : '';
  return town && !/область|україна/i.test(town) && normalized(town).includes(q) ? 4 : 99;
}
