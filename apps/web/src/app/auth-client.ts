import { createAuthClient } from "better-auth/client";
import { recoverSession } from "./session-recovery";

export const authClient = createAuthClient({
  fetchOptions: { onError: ({ error }) => recoverSession(error.code) },
});

class AuthRequestError extends Error {
  constructor(readonly code: string | undefined) {
    super("The sign-in service refused the request.");
  }
}

export async function assertAccepted(
  request: Promise<{ error: { code?: string | undefined } | null }>,
) {
  const { error } = await request;

  if (error) throw new AuthRequestError(error.code);
}
