import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { safeReturnTo } from '@/lib/auth-policy';
import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
export const metadata: Metadata = { title: 'Реєстрація' };
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeReturnTo((await searchParams).next);
  if (await getSession()) redirect(next);
  return (
    <div className="container-page py-14">
      <AuthForm mode="register" returnTo={next} />
    </div>
  );
}
