import { defineConfig } from "vitest/config";

const database = process.env.FABULA_TEST_DATABASE_URL;

if (!database) {
  console.warn(
    "FABULA_TEST_DATABASE_URL is not set: the tests that need PostgreSQL are skipped.",
  );
} else {
  const url = URL.parse(database);
  if (
    !url ||
    !/^postgres(ql)?:$/.test(url.protocol) ||
    !/^\/fabula_test(_[a-z0-9_]+)?$/.test(url.pathname) ||
    url.search
  ) {
    throw new Error(
      "FABULA_TEST_DATABASE_URL must name a disposable PostgreSQL database (fabula_test or fabula_test_*) without query parameters.",
    );
  }
}

export default defineConfig({
  envDir: false,
  test: {
    env: {
      DATABASE_URL: database ?? "",
      RECOMMENDER_URL: "http://recommender.test",
      RECOMMENDER_SECRET: "s".repeat(32),
      FABULA_CHAT_ANTHROPIC_API_KEY: "",
    },
    include: [
      "{apps,packages,tools}/*/test/**/*.test.{ts,tsx}",
      "tools/models.test.ts",
    ],
    fileParallelism: false,
    hookTimeout: 20_000,
  },
});
