'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw } from 'lucide-react';
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page py-20 text-center max-w-xl">
      <AlertCircle size={40} className="text-amber mx-auto" />
      <h1 className="section-heading mt-5">Не вдалося завантажити дані</h1>
      <p className="text-muted mt-4">
        Можливо, відсутнє підключення до Neon або сервер тимчасово недоступний. Перевірте інтернет,
        DATABASE_URL у .env та спробуйте ще раз.
      </p>
      <button className="btn btn-primary mt-7" onClick={() => reset()}>
        <RefreshCw size={16} /> Повторити
      </button>
      <div>
        <Link href="/" className="text-forest text-sm hover:underline inline-block mt-5">
          На головну
        </Link>
      </div>
    </div>
  );
}
