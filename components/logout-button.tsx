'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { neonAuthClient } from '@/lib/neon-auth-client';
export function LogoutButton() {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function logout() {
    setBusy(true);
    setError('');
    try {
      const ok = !(await neonAuthClient.signOut()).error;
      if (!ok) throw Error('Не вдалося вийти. Спробуйте ще раз.');
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="btn btn-light" disabled={busy} onClick={logout}>
        <LogOut size={17} />
        {busy ? 'Виходимо…' : 'Вийти'}
      </button>
      {error && (
        <p role="alert" className="text-danger text-xs mt-2">
          {error}
        </p>
      )}
    </div>
  );
}
