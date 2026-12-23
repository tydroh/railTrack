"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck, RotateCcw } from "lucide-react";
import { safeReturnTo } from "@/lib/auth-policy";
import { neonAuthClient } from "@/lib/neon-auth-client";

export function EmailVerificationForm({
  email,
  returnTo,
}: {
  email: string;
  returnTo: string;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!retryAfter) return;
    const timer = window.setInterval(() => {
      setRetryAfter((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfter]);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await neonAuthClient.emailOtp.verifyEmail({ email, otp: code });
      if (result.error) throw new Error("Код недійсний або прострочений. Перевірте його або надішліть новий.");
      const next = safeReturnTo(returnTo);
      window.location.assign(result.data?.token ? next : "/login?next=" + encodeURIComponent(next));
      return;
    } catch (verificationError) {
      setError((verificationError as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setResending(true);
    setError("");
    setMessage("");
    try {
      const result = await neonAuthClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) throw new Error("Не вдалося надіслати новий код. Спробуйте пізніше.");
      setRetryAfter(60);
      setMessage("Новий код надіслано.");
      return;
    } catch (resendError) {
      setError((resendError as Error).message);
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="mx-auto max-w-[500px] surface shadow-soft p-6 sm:p-9">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-moss text-forest">
        <MailCheck size={28} />
      </div>
      <span className="text-[11px] font-bold tracking-[0.13em] text-muted">
        ПІДТВЕРДЖЕННЯ ПОШТИ
      </span>
      <h1 className="mt-2 text-[27px] font-extrabold tracking-tight">
        Перевірте свою пошту
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Ми надіслали шестизначний код на{" "}
        <strong className="text-ink">{email}</strong>. Код дійсний 10 хвилин.
      </p>

      <form onSubmit={verify} className="mt-7 space-y-4">
        <label className="block">
          <span className="small-label">Код із листа</span>
          <input
            className="field text-center !text-[25px] !font-bold tracking-[0.38em]"
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="000000"
            required
            autoFocus
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-forest">
            {message}
          </p>
        )}

        <button
          className="btn btn-primary w-full"
          disabled={busy || code.length !== 6}
        >
          {busy ? "Перевіряємо..." : "Підтвердити пошту"}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-forest"
          href="/register"
        >
          <ArrowLeft size={16} />
          Інша адреса
        </Link>
        <button
          type="button"
          className="inline-flex items-center gap-2 text-sm font-semibold text-forest disabled:cursor-not-allowed disabled:opacity-50"
          onClick={resend}
          disabled={resending || retryAfter > 0}
        >
          <RotateCcw size={16} />
          {resending
            ? "Надсилаємо..."
            : retryAfter
              ? `Повторити через ${retryAfter} с`
              : "Надіслати код ще раз"}
        </button>
      </div>
    </div>
  );
}
