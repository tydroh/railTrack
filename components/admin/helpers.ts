export function dateISO(value: string) {
  return value.slice(0, 10);
}

export async function postJSON(url: string, value: unknown, method = 'POST') {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? 'Невідома помилка');
  return body;
}
