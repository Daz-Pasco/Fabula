import { randomUUID } from "node:crypto";
import { getAuth } from "@fabula/auth";
import { SESSION_HEADER } from "@fabula/contracts/identity/session-check";
import { getDatabase } from "@fabula/db/connection";
import { user } from "@fabula/db/schema";
import { ORPCError } from "@orpc/server";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { eq, inArray } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import { handleAuth } from "../src/http/auth";
import { createServerRpcClient } from "../src/router";

const testDatabase = process.env.FABULA_TEST_DATABASE_URL;

const origin = "http://fabula.test";
const ada = { id: randomUUID(), email: `ada-${randomUUID()}@fabula.test` };
const bea = { id: randomUUID(), email: `bea-${randomUUID()}@fabula.test` };

const clientOf = (cookie?: string) =>
  createServerRpcClient(
    () => new Request(origin, { headers: cookie ? { cookie } : {} }),
  );

const send = (path: string, cookie: string, sessionId: string) =>
  handleAuth(
    new Request(`${origin}/api/auth/${path}`, {
      method: "POST",
      headers: {
        cookie,
        origin,
        "content-type": "application/json",
        [SESSION_HEADER]: sessionId,
      },
      body: "{}",
    }),
  );

const isSaved = async (id: string) =>
  (await getDatabase().$count(user, eq(user.id, id))) === 1;

async function codeOf(request: Promise<unknown>) {
  try {
    await request;
  } catch (error) {
    if (error instanceof ORPCError) return error.code;
    throw error;
  }
}

describe.skipIf(!testDatabase)("an account over PostgreSQL", () => {
  async function signIn(userId: string) {
    const auth = betterAuth({ ...getAuth().options, plugins: [testUtils()] });
    const { test } = await auth.$context;
    const { session, headers } = await test.login({ userId });
    const cookie = headers.get("cookie");
    if (!cookie) throw new Error("Missing test session");

    return { id: session.id, cookie };
  }

  const removeReaders = () =>
    getDatabase()
      .delete(user)
      .where(inArray(user.id, [ada.id, bea.id]));

  beforeAll(() => {
    vi.stubEnv("BETTER_AUTH_URL", origin);
    vi.stubEnv("BETTER_AUTH_SECRET", "a made up secret, only for this test");
    vi.stubEnv("GOOGLE_CLIENT_ID", undefined);
    vi.stubEnv("GOOGLE_CLIENT_SECRET", undefined);
  });

  beforeEach(async () => {
    await removeReaders();
    await getDatabase()
      .insert(user)
      .values([ada, bea].map((reader) => ({ ...reader, name: "Reader" })));
  });

  afterAll(async () => {
    await removeReaders();
    await getDatabase().$client.end();
    vi.unstubAllEnvs();
  });

  test("any reader signs in and a request without a session opens nothing", async () => {
    const { cookie } = await signIn(bea.id);
    const stranger = clientOf();

    expect((await clientOf(cookie).identity.me()).user.id).toBe(bea.id);
    expect(await codeOf(stranger.identity.me())).toBe("UNAUTHORIZED");
    expect(await codeOf(stranger.library.list({}))).toBe("UNAUTHORIZED");
    expect(await codeOf(stranger.reader.documents.list({}))).toBe(
      "UNAUTHORIZED",
    );
  });

  test("a reader deletes their own account only", async () => {
    const { id, cookie } = await signIn(bea.id);
    const answer = await send("delete-user", cookie, id);

    expect(answer.status).toBe(200);
    expect(await isSaved(bea.id)).toBe(false);
    expect(await isSaved(ada.id)).toBe(true);
    expect(await codeOf(clientOf(cookie).identity.me())).toBe("UNAUTHORIZED");
  });
});
