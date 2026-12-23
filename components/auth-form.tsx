"use client";
import { useState } from "react";
import { safeReturnTo } from "@/lib/auth-policy";
import { neonAuthClient } from "@/lib/neon-auth-client";
import Link from "next/link";
import { LogIn, UserPlus, Eye, EyeOff } from "lucide-react";
export function AuthForm({
  mode,
  returnTo = "/account",
}: {
  mode: "login" | "register";
  returnTo?: string;
}) {
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const address = email.trim().toLowerCase();
      const callbackURL = window.location.origin + safeReturnTo(returnTo);
      const result = mode === "login"
        ? await neonAuthClient.signIn.email({ email: address, password, callbackURL })
        : await neonAuthClient.signUp.email({ email: address, password, name: name.trim(), callbackURL });
      if (result.error && !(mode === "login" && result.error.code === "EMAIL_NOT_VERIFIED"))
        throw new Error(result.error.message ?? "Помилка входу");
      if (!result.data?.user.emailVerified) {
        if (mode === "register" && result.data?.token) {
          await neonAuthClient.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" });
        }
        window.location.assign(`/verify-email?email=${encodeURIComponent(address)}&next=${encodeURIComponent(safeReturnTo(returnTo))}`);
        return;
      }
      window.location.assign(safeReturnTo(returnTo));
      return;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-[460px] mx-auto surface shadow-soft p-6 sm:p-9">
      <div className="h-12 w-12 rounded-xl bg-moss text-forest flex items-center justify-center mb-4">
        {mode === "login" ? <LogIn /> : <UserPlus />}
      </div>
      <h1 className="text-[27px] tracking-tight font-extrabold">
        {mode === "login" ? "Раді бачити знову" : "Створити акаунт"}
      </h1>
      <p className="text-muted text-sm mt-1">
        {mode === "login"
          ? "Увійдіть, щоб мати свої маршрути завжди поруч."
          : "Зберігайте улюблені сполучення. Після реєстрації ми надішлемо код на вашу пошту."}
      </p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {mode === "register" && (
          <label className="block">
            <span className="small-label">Ваше ім’я</span>
            <input
              autoComplete="name"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={70}
            />
          </label>
        )}
        <label className="block">
          <span className="small-label">
            Електронна пошта
          </span>
          <input
            autoComplete={mode === "login" ? "username" : "email"}
            maxLength={180}
            type="email"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="small-label">Пароль</span>
          <span className="relative block">
            <input
              className="field !pr-12"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={100}
              required
              minLength={mode === "register" ? 10 : 1}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Приховати пароль" : "Показати пароль"}
              aria-pressed={show}
              className="absolute right-3 top-3 text-muted"
            >
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </span>
          {mode === "register" && (
            <span className="text-[11px] text-muted">
              Щонайменше 10 символів.
            </span>
          )}
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <button
          className="btn btn-primary w-full"
          disabled={busy}
          type="submit"
        >
          {busy
            ? "Обробляємо..."
            : mode === "login"
              ? "Увійти"
              : "Зареєструватися"}
        </button>
      </form>
      <p className="text-sm text-muted text-center mt-6">
        {mode === "login" ? (
          <>
            Ще немає акаунта?{" "}
            <Link
              className="font-bold text-forest hover:underline"
              href={
                "/register?next=" + encodeURIComponent(safeReturnTo(returnTo))
              }
            >
              Зареєструватися
            </Link>
          </>
        ) : (
          <>
            Уже є акаунт?{" "}
            <Link
              className="font-bold text-forest hover:underline"
              href={"/login?next=" + encodeURIComponent(safeReturnTo(returnTo))}
            >
              Увійти
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
