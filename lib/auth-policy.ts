import { z } from "zod";
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Введіть коректну електронну адресу.")
  .max(180);
export function safeReturnTo(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\r\n]/.test(value)
  )
    return "/account";
  try {
    const u = new URL(value, "https://railtrack.invalid");
    if (
      u.origin !== "https://railtrack.invalid" ||
      ["/login", "/register", "/verify-email", "/api"].some(
        (p) => u.pathname === p || u.pathname.startsWith(p + "/"),
      )
    )
      return "/account";
    return u.pathname + u.search + u.hash;
  } catch {
    return "/account";
  }
}
export function sameOriginMutation(
  origin: string | null,
  expected: string,
  fetchSite: string | null,
) {
  if (fetchSite === "cross-site") return false;
  if (!origin)
    return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
  try {
    return new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}
