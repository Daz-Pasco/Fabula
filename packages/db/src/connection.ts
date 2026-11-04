import { getDatabaseEnvironment } from "@fabula/env/database";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { describeFailure } from "./errors";
import { relations } from "./relations";

const timeouts = {
  connectionTimeoutMillis: 3_000,
  statement_timeout: 8_000,
  lock_timeout: 2_000,
  idle_in_transaction_session_timeout: 15_000,
};

function connectDatabase() {
  const environment = getDatabaseEnvironment();
  const pool = new Pool({
    connectionString: environment.DATABASE_URL,
    max: environment.DATABASE_POOL_MAX,
    allowExitOnIdle: true,
    ...timeouts,
  });

  pool.on("connect", (client) => {
    client.on("error", (error) =>
      console.error("db.connection", describeFailure(error)),
    );
  });
  pool.on("error", () => {});

  return drizzle({ client: pool, relations });
}

type Database = ReturnType<typeof connectDatabase>;

export const snapshot = {
  isolationLevel: "repeatable read",
  accessMode: "read only",
} as const;

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

let cachedDatabase: Database | undefined;

export function getDatabase() {
  cachedDatabase ??= connectDatabase();
  return cachedDatabase;
}
