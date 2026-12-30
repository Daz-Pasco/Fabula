import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";

interface GoogleCredentials {
  GOOGLE_CLIENT_ID?: string | undefined;
  GOOGLE_CLIENT_SECRET?: string | undefined;
}

export function googleProvider(environment: GoogleCredentials) {
  if (!environment.GOOGLE_CLIENT_ID || !environment.GOOGLE_CLIENT_SECRET) {
    return {};
  }

  return {
    google: {
      clientId: environment.GOOGLE_CLIENT_ID,
      clientSecret: environment.GOOGLE_CLIENT_SECRET,
      disableIdTokenSignIn: true,
      disableDefaultScope: true,
      scope: ["openid", "email", "profile"],
      includeGrantedScopes: false,
      prompt: "select_account" as const,
      overrideUserInfoOnSignIn: true,
    },
  };
}

export function refuseWiderAccess(body?: {
  scopes?: unknown;
  additionalParams?: unknown;
}) {
  if (body?.scopes !== undefined || body?.additionalParams !== undefined) {
    throw new APIError("BAD_REQUEST");
  }
}

const dropTokens = async () => ({
  data: {
    accessToken: null,
    accessTokenExpiresAt: null,
    refreshToken: null,
    refreshTokenExpiresAt: null,
    idToken: null,
  },
});

export const accountHooks: NonNullable<
  BetterAuthOptions["databaseHooks"]
>["account"] = {
  create: { before: dropTokens },
  update: { before: dropTokens },
};
