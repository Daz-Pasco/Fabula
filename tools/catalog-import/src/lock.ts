import { getDatabase } from "@fabula/db/connection";
import { describeFailure } from "@fabula/db/errors";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";

const LOCK = 20_261_222;

export async function lockImport() {
  const app = getDatabase();
  const connection = await app.$client.connect();
  const database = drizzle({ client: connection, relations: app._.relations });
  const { rows } = await database
    .execute<{ locked: boolean }>(
      sql`select pg_try_advisory_lock(${LOCK}) as locked`,
    )
    .catch((error: unknown) => {
      connection.release(true);
      throw new Error(`Cannot lock the catalog: ${describeFailure(error)}`);
    });

  if (!rows[0]?.locked) {
    connection.release(true);
    throw new Error("Another import is running");
  }

  connection.on("error", (cause) => {
    throw new Error("The import lost its lock", { cause });
  });

  return {
    database,
    release: async () => {
      connection.release(true);
      await app.$client.end();
    },
  };
}
