import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getDatabase } from "@fabula/db/connection";
import {
  bookmark,
  edition,
  operationReceipt,
  personalDocument,
  readerText,
  readingPosition,
  user,
  work,
} from "@fabula/db/schema";
import { textFiles, textFolder } from "@fabula/env/reader";
import { createRouterClient, ORPCError } from "@orpc/server";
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
import { handleTextImage } from "../src/http/texts";
import { readerRouter } from "../src/modules/reader";

vi.mock("@fabula/auth/session", () => ({
  readSession: async (headers: Headers) => {
    const id = headers.get("x-reader");

    return id && { id: `session-${id}`, user: { id } };
  },
}));

const testDatabase = process.env.FABULA_TEST_DATABASE_URL;

const words = "The captain left the harbour at dawn.";
const range = { section: 0, start: 4, end: 11 };
const quote = "captain";
const outline = {
  language: "en",
  start: { section: 0, offset: 0 },
  sections: [{ length: words.length }],
  contents: [],
};

const requestOf = (readerId: string) =>
  new Request("http://fabula.test", { headers: { "x-reader": readerId } });

const clientOf = (readerId: string) =>
  createRouterClient(readerRouter, {
    context: { request: requestOf(readerId) },
  });

type Client = ReturnType<typeof clientOf>;

async function failureOf(request: Promise<unknown>) {
  try {
    await request;
  } catch (error) {
    if (error instanceof ORPCError) return error;
    throw error;
  }
}

const codeOf = async (request: Promise<unknown>) =>
  (await failureOf(request))?.code;

describe.skipIf(!testDatabase)("the reader over PostgreSQL", () => {
  let root: string;
  let ada: string;
  let bea: string;
  let editionId: string;
  let documentId: string;
  let catalogText: string;
  let privateText: string;

  async function prepareText(source: {
    editionId?: string;
    documentId?: string;
  }) {
    const id = randomUUID();
    const files = textFiles(join(textFolder(id), "v1"));

    await mkdir(files.sections, { recursive: true });
    await mkdir(files.images);
    await writeFile(files.section(0), `<p>${words}</p>`);
    await writeFile(files.image("0.png"), "image");
    await writeFile(files.image("9.png"), "outside the index");
    await getDatabase()
      .insert(readerText)
      .values({
        id,
        ...source,
        digest: "v1",
        textDigest: "words",
        outline: { ...outline, images: ["0.png"] },
      });

    return id;
  }

  const publishAgain = (textId: string) =>
    getDatabase()
      .update(readerText)
      .set({ digest: "v2" })
      .where(eq(readerText.id, textId));

  const deleteDocument = () =>
    getDatabase()
      .delete(personalDocument)
      .where(eq(personalDocument.id, documentId));

  const savePosition = (client: Client, textId: string, digest = "v1") =>
    client.savePosition({
      textId,
      digest,
      operationId: randomUUID(),
      expectedRevision: null,
      at: { section: 0, offset: 4 },
    });

  const openImage = (readerId: string, textId: string, digest = "v1") =>
    handleTextImage(requestOf(readerId), { textId, digest, image: "0.png" });

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "fabula-access-"));
    vi.stubEnv("FABULA_READER_ROOT", root);
    vi.stubEnv("FABULA_SPEECH_URL", "http://speech.test");
    vi.stubGlobal("fetch", async () => {
      return new Response("audio", {
        headers: { "Content-Type": "audio/wav", "Content-Length": "5" },
      });
    });
  });

  beforeEach(async () => {
    ada = randomUUID();
    bea = randomUUID();
    editionId = randomUUID();
    documentId = randomUUID();

    const database = getDatabase();

    await database.insert(user).values(
      [ada, bea].map((id) => ({
        id,
        name: "Reader",
        email: `${id}@fabula.test`,
      })),
    );
    await database.insert(work).values({
      id: editionId,
      title: "The harbour",
      authors: ["Ada"],
      genres: ["Sea"],
      year: 1900,
      search: "",
    });
    await database.insert(edition).values({
      id: editionId,
      workId: editionId,
      title: "The harbour",
      language: "en",
      pages: 1,
      sourceUrl: "",
      publisher: "",
      licenseUrl: "",
      rightsNote: "",
      epubSha256: "",
      coverSha256: "",
      published: true,
    });
    await database.insert(personalDocument).values({
      id: documentId,
      userId: ada,
      title: "My notes",
      format: "txt",
      state: "ready",
    });
    catalogText = await prepareText({ editionId });
    privateText = await prepareText({ documentId });

    return async () => {
      await database.delete(user).where(inArray(user.id, [ada, bea]));
      await database
        .delete(readerText)
        .where(eq(readerText.editionId, editionId));
      await database.delete(edition).where(eq(edition.id, editionId));
      await database.delete(work).where(eq(work.id, editionId));
    };
  });

  afterAll(async () => {
    await getDatabase().$client.end();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(root, { recursive: true });
  });

  test("an answer stops at character 67 in both sources, even with a longer selection", async () => {
    const reader = clientOf(ada);
    const story =
      "Nora arrivò al molo con una bussola d'ottone. Il fanale era spento. Nora annotò un solo nome sul registro: Leda.";
    const question = "Che strumento portava Nora al molo?";
    const readTo = { section: 0, offset: 67 };
    for (const textId of [catalogText, privateText]) {
      await writeFile(
        textFiles(join(textFolder(textId), "v1")).section(0),
        `<p>${story}</p>`,
      );
      await getDatabase()
        .update(readerText)
        .set({
          outline: {
            ...outline,
            language: "it",
            sections: [{ length: story.length }],
          },
        })
        .where(eq(readerText.id, textId));
      for (const mode of ["spoiler-free", "passage"] as const) {
        const answer = await reader.ask({
          textId,
          digest: "v1",
          question,
          readTo,
          mode,
          action: "find",
          protect: mode === "passage",
          selection: { section: 0, start: 0, end: story.length },
        });
        expect(answer).toMatchObject({
          status: "passages",
          passages: [
            {
              range: { section: 0, start: 0, end: 67 },
              quote:
                "Nora arrivò al molo con una bussola d'ottone. Il fanale era spento.",
            },
          ],
        });
      }
    }
  });

  const uses: Record<string, (client: Client, textId: string) => unknown> = {
    text: (client, textId) => client.text({ textId }),
    section: (client, textId) =>
      client.section({ textId, digest: "v1", section: 0 }),
    search: (client, textId) =>
      client.search({ textId, digest: "v1", query: quote }),
    position: (client, textId) => client.position({ textId }),
    savePosition: (client, textId) => savePosition(client, textId),
    listBookmarks: (client, textId) => client.bookmarks.list({ textId }),
    createBookmark: (client, textId) =>
      client.bookmarks.create({
        textId,
        digest: "v1",
        range,
        operationId: randomUUID(),
      }),
    ask: (client, textId) =>
      client.ask({
        textId,
        digest: "v1",
        mode: "study",
        action: "find",
        question: quote,
        readTo: { section: 0, offset: words.length },
        protect: true,
      }),
    speak: (client, textId) =>
      client.speak({
        textId,
        digest: "v1",
        voice: "af_heart",
        from: { section: 0, offset: 0 },
      }),
  };

  test("a document opens only for its owner, once it is ready", async () => {
    const failure = async (name: string, readerId: string, textId: string) =>
      codeOf(Promise.resolve(uses[name]?.(clientOf(readerId), textId)));

    for (const name of Object.keys(uses)) {
      expect(await failure(name, ada, privateText), name).toBeUndefined();
      expect(await failure(name, bea, privateText), name).toBe("NOT_FOUND");
      expect(await failure(name, bea, catalogText), name).toBeUndefined();
    }

    await getDatabase()
      .update(personalDocument)
      .set({ state: "processing" })
      .where(eq(personalDocument.id, documentId));

    for (const name of Object.keys(uses)) {
      expect(await failure(name, ada, privateText), name).toBe("NOT_FOUND");
    }
  });

  test("an image has the access and the cache of its text", async () => {
    const own = await openImage(ada, privateText);
    const shared = await openImage(bea, catalogText);

    expect(own.status).toBe(200);
    expect(own.headers.get("Cache-Control")).toBe("private, no-store");
    expect(shared.status).toBe(200);
    expect(shared.headers.get("Cache-Control")).toContain("immutable");

    const refused = await openImage(bea, privateText);

    expect(refused.status).toBe(404);
    expect(refused.headers.get("Cache-Control")).toBe("private, no-store");
    expect((await openImage(ada, catalogText, "v0")).status).toBe(404);
    expect((await openImage("", catalogText)).status).toBe(401);
    const notListed = await handleTextImage(requestOf(ada), {
      textId: privateText,
      digest: "v1",
      image: "9.png",
    });
    expect(notListed.status).toBe(404);
  });

  test("an old version, a missing text and a conflict are three failures", async () => {
    const reader = clientOf(ada);

    await savePosition(reader, catalogText);
    expect(await codeOf(savePosition(reader, catalogText))).toBe("CONFLICT");

    await publishAgain(catalogText);

    for (const name of [
      "section",
      "search",
      "savePosition",
      "createBookmark",
      "ask",
      "speak",
    ]) {
      const failure = await failureOf(
        Promise.resolve(uses[name]?.(reader, catalogText)),
      );

      expect(failure, name).toMatchObject({
        code: "TEXT_VERSION_CHANGED",
        defined: true,
      });
    }

    expect(await reader.position({ textId: catalogText })).toMatchObject({
      revision: 1,
    });
    expect(await codeOf(savePosition(reader, randomUUID()))).toBe("NOT_FOUND");
  });

  test("a save whose answer was lost is found after a new version", async () => {
    const reader = clientOf(ada);
    const place = {
      textId: catalogText,
      digest: "v1",
      operationId: randomUUID(),
      expectedRevision: null,
      at: { section: 0, offset: 4 },
    };
    const mark = {
      textId: catalogText,
      digest: "v1",
      operationId: randomUUID(),
      range,
    };
    const position = await reader.savePosition(place);
    const created = await reader.bookmarks.create(mark);

    await publishAgain(catalogText);

    expect(await reader.savePosition(place)).toEqual(position);
    expect(await reader.bookmarks.create(mark)).toEqual(created);
    expect(await reader.bookmarks.list({ textId: catalogText })).toEqual([
      created,
    ]);
  });

  test("nothing of a deleted document is left, not even in a retry", async () => {
    const reader = clientOf(ada);
    const place = {
      textId: privateText,
      digest: "v1",
      operationId: randomUUID(),
      expectedRevision: null,
      at: { section: 0, offset: 4 },
    };
    const mark = {
      textId: privateText,
      digest: "v1",
      operationId: randomUUID(),
      range,
    };

    await reader.savePosition(place);

    const { id } = await reader.bookmarks.create(mark);
    const note = {
      id,
      note: "my secret",
      expectedRevision: 1,
      operationId: randomUUID(),
    };

    await reader.bookmarks.editNote(note);
    await deleteDocument();

    expect(await codeOf(reader.savePosition(place))).toBe("NOT_FOUND");
    expect(await codeOf(reader.bookmarks.create(mark))).toBe("NOT_FOUND");
    expect(await codeOf(reader.bookmarks.editNote(note))).toBe("NOT_FOUND");

    const database = getDatabase();
    const receipts = JSON.stringify(
      await database
        .select()
        .from(operationReceipt)
        .where(eq(operationReceipt.userId, ada)),
    );

    expect(receipts).toContain(id);
    expect(receipts).not.toContain(quote);
    expect(receipts).not.toContain(note.note);
    expect(
      await database.$count(readerText, eq(readerText.id, privateText)),
    ).toBe(0);
    expect(
      await database.$count(bookmark, eq(bookmark.textId, privateText)),
    ).toBe(0);
    expect(
      await database.$count(
        readingPosition,
        eq(readingPosition.textId, privateText),
      ),
    ).toBe(0);
  });
});
