import type { GenericEndpointContext } from "@better-auth/core";
import {
  SESSION_HEADER,
  SESSION_MISMATCH,
} from "@fabula/contracts/identity/session-check";
import { APIError } from "better-auth/api";

async function readSession(context: GenericEndpointContext) {
  const { authCookies, internalAdapter, secret } = context.context;
  const token = await context.getSignedCookie(
    authCookies.sessionToken.name,
    secret,
  );

  return token ? internalAdapter.findSession(token) : null;
}

export async function requireNamedSession(context: GenericEndpointContext) {
  const current = await readSession(context);

  if (!current) {
    throw new APIError("UNAUTHORIZED", { code: "UNAUTHORIZED" });
  }

  if (current.session.id !== context.headers?.get(SESSION_HEADER)) {
    throw new APIError("CONFLICT", { code: SESSION_MISMATCH });
  }

  return current.session;
}
