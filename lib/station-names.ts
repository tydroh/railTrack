const letters: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
  "'": '',
  '’': '',
};
export function stationLatin(name: string) {
  return name
    .replace(/зг/gi, (m) => (m[0] === 'З' ? 'Zgh' : 'zgh'))
    .split('')
    .map((c, i, chars) => {
      const lower = c.toLowerCase(),
        start = i === 0 || !/[а-яіїєґ]/i.test(chars[i - 1]);
      const part =
        (start
          ? ({ є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' } as Record<string, string>)[lower]
          : undefined) ?? letters[lower];
      return part === undefined
        ? c
        : c === lower
          ? part
          : part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');
}
