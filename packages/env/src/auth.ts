import { z } from "zod";
import { environmentReader } from "./read";

const isSecure = ({ protocol, hostname }: URL) =>
  protocol === "https:" || hostname === "localhost";

const authEnvironmentSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
  })
  .refine(
    (environment) =>
      environment.NODE_ENV !== "production" ||
      isSecure(new URL(environment.BETTER_AUTH_URL)),
    { path: ["BETTER_AUTH_URL"] },
  )
  .refine(
    (environment) =>
      Boolean(environment.GOOGLE_CLIENT_ID) ===
      Boolean(environment.GOOGLE_CLIENT_SECRET),
    { path: ["GOOGLE_CLIENT_ID"] },
  );

export const getAuthEnvironment = environmentReader(authEnvironmentSchema);
