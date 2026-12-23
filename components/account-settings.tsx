"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowUpRight,
  Heart,
  Bell,
  ShieldCheck,
  CheckCircle2,
  Info,
} from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { neonAuthClient } from "@/lib/neon-auth-client";
type Tab = "profile" | "password";
export function AccountSettings({
  name: initialName,
  email: initialEmail,
  favoriteCount = 0,
  memberSince = "",
  isAdmin = false,
}: {
  name: string;
  email: string;
  favoriteCount?: number;
  memberSince?: string;
  isAdmin?: boolean;
}) {
  const router = useRouter(),
    [tab, setTab] = useState<Tab>("profile"),
    [name, setName] = useState(initialName),
    [email, setEmail] = useState(initialEmail),
    [old, setOld] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(""),
    [profileMessage, setProfileMessage] = useState(""),
    [passwordMessage, setPasswordMessage] = useState(""),
    [profileError, setProfileError] = useState(""),
    [passwordError, setPasswordError] = useState("");
  const emailChanged = email.trim().toLowerCase() !== initialEmail,
    profileDirty = name !== initialName || email !== initialEmail,
    passwordDirty = !!(old || password || confirm);
  const initials = initialName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  function switchTab(value: Tab) {
    setTab(value);
  }
  function tabsKey(e: React.KeyboardEvent) {
    let next: Tab;
    if (e.key === "ArrowRight" || e.key === "ArrowDown")
      next = tab === "profile" ? "password" : "profile";
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = tab === "profile" ? "password" : "profile";
    else if (e.key === "Home") next = "profile";
    else if (e.key === "End") next = "password";
    else return;
    e.preventDefault();
    setTab(next);
    document.getElementById("account-tab-" + next)?.focus();
  }
  function reset(action: Tab) {
    if (action === "profile") {
      setName(initialName);
      setEmail(initialEmail);
      setProfileError("");
      setProfileMessage("");
    } else {
      setOld("");
      setPassword("");
      setConfirm("");
      setPasswordError("");
      setPasswordMessage("");
    }
  }
  function focusError(action: Tab) {
    requestAnimationFrame(() =>
      document.getElementById("account-feedback-" + action)?.focus(),
    );
  }
  async function submit(e: React.FormEvent, action: Tab) {
    e.preventDefault();
    const error = action === "profile" ? setProfileError : setPasswordError,
      message = action === "profile" ? setProfileMessage : setPasswordMessage;
    error("");
    message("");
    if (action === "password" && password !== confirm) {
      error("Нові паролі не збігаються.");
      focusError(action);
      return;
    }
    setBusy(action);
    try {
      if (action === "password") {
        const result = await neonAuthClient.changePassword({
          currentPassword: old,
          newPassword: password,
          revokeOtherSessions: true,
        });
        if (result.error) throw Error(result.error.message ?? "Не вдалося змінити пароль.");
        setOld("");
        setPassword("");
        setConfirm("");
        message("Пароль змінено.");
      } else {
        if (emailChanged) {
          const result = await neonAuthClient.changeEmail({
            newEmail: email.trim().toLowerCase(),
            callbackURL: window.location.origin + "/account",
          });
          if (result.error) throw Error(result.error.message ?? "Не вдалося змінити пошту.");
        }
        if (name.trim() !== initialName) {
          const result = await neonAuthClient.updateUser({ name: name.trim() });
          if (result.error) throw Error(result.error.message ?? "Не вдалося змінити ім’я.");
        }
        message(emailChanged ? "Перевірте пошту для підтвердження зміни адреси." : "Профіль оновлено.");
      }
      router.refresh();
      return;
    } catch (e) {
      error((e as Error).message);
      focusError(action);
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="account-layout">
      <aside className="account-sidebar">
        <div className="account-identity">
          <div className="account-avatar" aria-hidden="true">
            {initials}
          </div>
          <div>
            <strong>{initialName}</strong>
            <span>З вами з {memberSince}</span>
          </div>
        </div>
        <div
          className="account-tabs"
          role="tablist"
          aria-label="Налаштування профілю"
          onKeyDown={tabsKey}
        >
          {(["profile", "password"] as const).map((t) => (
            <button
              key={t}
              type="button"
              id={"account-tab-" + t}
              role="tab"
              aria-selected={tab === t}
              aria-controls={"account-panel-" + t}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => switchTab(t)}
            >
              {t === "profile" ? (
                <UserRound size={18} />
              ) : (
                <LockKeyhole size={18} />
              )}
              {t === "profile" ? "Особисті дані" : "Безпека"}
            </button>
          ))}
        </div>
        <nav className="account-shortcuts" aria-label="Ваші розділи">
          <Link href="/favorites">
            <Heart size={17} />
            <span>Збережені маршрути</span>
            <b>{favoriteCount}</b>
          </Link>
          <Link href="/notifications">
            <Bell size={17} />
            <span>Сповіщення</span>
            <ArrowUpRight size={15} />
          </Link>
          {isAdmin && (
            <Link href="/admin">
              <ShieldCheck size={17} />
              <span>Адмінпанель</span>
              <ArrowUpRight size={15} />
            </Link>
          )}
        </nav>
        <div className="account-logout">
          <LogoutButton />
        </div>
      </aside>
      <div className="surface account-panel">
        <section
          role="tabpanel"
          id="account-panel-profile"
          aria-labelledby="account-tab-profile"
          hidden={tab !== "profile"}
          tabIndex={0}
        >
          <form onSubmit={(e) => void submit(e, "profile")}>
            <header className="account-section-heading">
              <h2>Особисті дані</h2>
              <p>Ім’я у профілі та пошта для входу в акаунт.</p>
            </header>
            <div className="account-fields">
              <label>
                <span className="small-label">Ім’я</span>
                <input
                  name="name"
                  autoComplete="name"
                  className="field"
                  required
                  minLength={2}
                  maxLength={70}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setProfileMessage("");
                  }}
                />
              </label>
              <label>
                <span className="small-label">Електронна пошта</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  className="field"
                  required
                  maxLength={180}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setProfileMessage("");
                  }}
                  aria-describedby="account-email-hint"
                />
                <span className="account-hint" id="account-email-hint">
                  Використовується для входу. Нову адресу потрібно підтвердити
                  кодом із листа.
                </span>
              </label>

              {profileError && (
                <p
                  id="account-feedback-profile"
                  tabIndex={-1}
                  role="alert"
                  className="account-feedback error"
                >
                  {profileError}
                </p>
              )}
              {profileMessage && (
                <p role="status" className="account-feedback success">
                  <CheckCircle2 size={17} />
                  {profileMessage}
                </p>
              )}
            </div>
            <footer className="account-form-footer">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!!busy || !profileDirty}
              >
                {busy === "profile" ? "Зберігаємо…" : "Зберегти зміни"}
              </button>
              {profileDirty && (
                <button
                  type="button"
                  className="account-reset"
                  disabled={!!busy}
                  onClick={() => reset("profile")}
                >
                  Скасувати
                </button>
              )}
              <span>{profileDirty ? "Є незбережені зміни" : ""}</span>
            </footer>
          </form>
        </section>
        <section
          role="tabpanel"
          id="account-panel-password"
          aria-labelledby="account-tab-password"
          hidden={tab !== "password"}
          tabIndex={0}
        >
          <form onSubmit={(e) => void submit(e, "password")}>
            <header className="account-section-heading">
              <h2>Безпека</h2>
              <p>Змініть пароль для входу в акаунт.</p>
            </header>
            <div className="account-fields">
              <label>
                <span className="small-label">Поточний пароль</span>
                <input
                  name="currentPassword"
                  className="field"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={100}
                  value={old}
                  onChange={(e) => {
                    setOld(e.target.value);
                    setPasswordMessage("");
                  }}
                />
              </label>
              <label>
                <span className="small-label">Новий пароль</span>
                <span className="account-password-input">
                  <input
                    name="newPassword"
                    className="field"
                    type={show ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={10}
                    maxLength={100}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setPasswordMessage("");
                    }}
                    aria-describedby="account-password-hint"
                  />
                  <button
                    type="button"
                    aria-label={
                      show ? "Приховати новий пароль" : "Показати новий пароль"
                    }
                    aria-pressed={show}
                    onClick={() => setShow((v) => !v)}
                  >
                    {show ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </span>
                <span id="account-password-hint" className="account-hint">
                  Щонайменше 10 символів.
                </span>
              </label>
              <label>
                <span className="small-label">Повторіть новий пароль</span>
                <input
                  name="confirmPassword"
                  className="field"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={100}
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    setPasswordMessage("");
                  }}
                  aria-invalid={!!confirm && password !== confirm}
                />
                {confirm && password !== confirm && (
                  <span className="account-hint text-danger">
                    Паролі поки не збігаються.
                  </span>
                )}
              </label>
              <p className="account-security-note">
                <Info size={16} />
                <span>
                  Інші пристрої вийдуть з акаунта після зміни пароля. На цьому
                  пристрої ви залишитесь у системі.
                </span>
              </p>
              {passwordError && (
                <p
                  id="account-feedback-password"
                  tabIndex={-1}
                  role="alert"
                  className="account-feedback error"
                >
                  {passwordError}
                </p>
              )}
              {passwordMessage && (
                <p role="status" className="account-feedback success">
                  <CheckCircle2 size={17} />
                  {passwordMessage}
                </p>
              )}
            </div>
            <footer className="account-form-footer">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!!busy || !passwordDirty}
              >
                {busy === "password" ? "Змінюємо…" : "Оновити пароль"}
              </button>
              {passwordDirty && (
                <button
                  type="button"
                  className="account-reset"
                  disabled={!!busy}
                  onClick={() => reset("password")}
                >
                  Очистити
                </button>
              )}
            </footer>
          </form>
        </section>
      </div>
    </div>
  );
}
