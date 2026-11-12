import { SESSION_MISMATCH } from "@fabula/contracts/identity/session-check";

export function recoverSession(code: string | undefined) {
  if (
    (code !== "UNAUTHORIZED" && code !== SESSION_MISMATCH) ||
    window.location.pathname === "/login"
  ) {
    return;
  }

  const search = new URLSearchParams({
    redirect:
      window.location.pathname + window.location.search + window.location.hash,
    reauthenticate: "true",
  });

  window.location.replace(`/login?${search}`);
}
