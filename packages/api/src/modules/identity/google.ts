import { getAuthEnvironment } from "@fabula/env/auth";

export function isGoogleEnabled() {
  return Boolean(getAuthEnvironment().GOOGLE_CLIENT_ID);
}
