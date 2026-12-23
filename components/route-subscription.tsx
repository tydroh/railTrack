"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { StationPicker } from "@/components/station-picker";

export function RouteSubscription() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);
  const destinationInput = useRef<HTMLInputElement>(null);

  return (
    <section className="surface grid gap-6 p-6 md:grid-cols-2 md:p-8">
      <div>
        <h2 className="text-2xl font-bold">Стеж за своїм напрямком</h2>
        <p className="mt-2 text-sm text-muted">Обери станції - повідомлення про зміни з’являться у твоєму акаунті.</p>
      
      </div>
      <form className="space-y-3" onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setMessage("");
        setLoginRequired(false);
        try {
          const response = await fetch('/api/favorites', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to, label: '', notificationsEnabled: true }),
          });
          const data = await response.json();
          setLoginRequired(response.status === 401);
          setMessage(response.ok ? 'Підписку увімкнено. Керувати нею можна в розділі «Збережене».' : data.error || 'Не вдалося зберегти підписку.');
        } catch {
          setMessage('Не вдалося з’єднатися. Спробуй ще раз.');
        } finally { setPending(false); }
      }}>
        <StationPicker label="Звідки" value={from} onChange={setFrom} onSelect={() => destinationInput.current?.focus()} />
        <StationPicker label="Куди" value={to} onChange={setTo} inputRef={destinationInput} />
        <button type="submit" className="btn btn-primary w-full" disabled={pending || !from || !to || from === to}>
          {pending ? 'Зберігаємо…' : 'Стежити за змінами'}
        </button>
        {message && <p role="status" className="text-sm text-muted">{message}</p>}
        {loginRequired && <Link className="inline-block text-sm font-semibold text-forest" href="/login">Увійти в акаунт →</Link>}
      </form>
    </section>
  );
}
