import { describe, it, expect } from "vitest";
import { safeReturnTo, sameOriginMutation } from "@/lib/auth-policy";
describe("authentication policy", () => {
  it("permits only local return pages", () => {
    expect(safeReturnTo("/favorites?x=1")).toBe("/favorites?x=1");
    for (const s of [
      "https://evil.test",
      "//evil.test",
      "/\\evil.test",
      "/login",
      "/verify-email?email=user@example.com",
      "/api/auth/logout",
      "/\n/evil.test",
    ])
      expect(safeReturnTo(s)).toBe("/account");
  });
  it("rejects cross-site writes", () => {
    expect(
      sameOriginMutation(
        "https://evil.test",
        "https://railtrack.test",
        "cross-site",
      ),
    ).toBe(false);
    expect(
      sameOriginMutation(
        "https://evil.test",
        "https://railtrack.test",
        "same-origin",
      ),
    ).toBe(false);
    expect(
      sameOriginMutation(
        "https://railtrack.test",
        "https://railtrack.test",
        "same-origin",
      ),
    ).toBe(true);
  });
});
