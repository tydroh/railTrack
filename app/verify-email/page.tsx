import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmailVerificationForm } from "@/components/email-verification-form";
import { getSession } from "@/lib/auth";
import { emailSchema, safeReturnTo } from "@/lib/auth-policy";

export const metadata: Metadata = { title: "Підтвердження пошти" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = safeReturnTo(params.next);
  const parsedEmail = emailSchema.safeParse(params.email);
  if (!parsedEmail.success)
    redirect(`/register?next=${encodeURIComponent(next)}`);
  const session = await getSession();
  if (session?.emailVerifiedAt) redirect(next);
  if (session && session.email !== parsedEmail.data) redirect("/account");

  return (
    <div className="container-page py-14">
      <EmailVerificationForm email={parsedEmail.data} returnTo={next} />
    </div>
  );
}
