import { getDatabaseEnvironment } from "@fabula/env/database";
import { loadEnvironmentFile } from "@fabula/env/load";
import { defineConfig } from "drizzle-kit";

loadEnvironmentFile();

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./src/migrations",
  dialect: "postgresql",
  schemaFilter: ["public"],
  dbCredentials: { url: getDatabaseEnvironment().DATABASE_URL },
});
