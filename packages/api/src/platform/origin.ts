import { getAuthEnvironment } from "@fabula/env/auth";

export function isSameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");

  return (
    request.headers.get("origin") ===
      new URL(getAuthEnvironment().BETTER_AUTH_URL).origin &&
    (fetchSite === null || fetchSite === "same-origin")
  );
}
