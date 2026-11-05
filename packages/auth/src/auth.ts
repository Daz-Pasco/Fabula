import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { getDatabase } from "@fabula/db/connection";
import * as schema from "@fabula/db/schema";
import { getAuthEnvironment } from "@fabula/env/auth";
import { betterAuth } from "better-auth";
import { admitGoogleAccount } from "./admission";
import { accountHooks, googleProvider } from "./google";
import { logger } from "./logging";
import { checkRequest } from "./request-checks";

function createAuth() {
  const environment = getAuthEnvironment();

  return betterAuth({
    appName: "Fabula",
    baseURL: environment.BETTER_AUTH_URL,
    trustedOrigins: [new URL(environment.BETTER_AUTH_URL).origin],
    secret: environment.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDatabase(), {
      provider: "pg",
      schema,
      transaction: true,
    }),
    emailAndPassword: { enabled: false },
    socialProviders: googleProvider(environment),
    account: { accountLinking: { enabled: false } },
    databaseHooks: { account: accountHooks },
    user: {
      validateUserInfo: admitGoogleAccount,
      deleteUser: { enabled: true },
    },
    hooks: { before: checkRequest },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      freshAge: 0,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    advanced: { cookiePrefix: "fabula" },
    logger,
    onAPIError: { throw: true, errorURL: "/login" },
    rateLimit: {
      enabled: true,
      storage: "memory",
      window: 60,
      max: 100,
      customRules: { "/sign-in/social": { window: 60, max: 10 } },
    },
  });
}

let cachedAuth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  cachedAuth ??= createAuth();
  return cachedAuth;
}
