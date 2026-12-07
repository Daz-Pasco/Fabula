// @vitest-environment jsdom
import "./setup";
import { defaultAssistantSettings } from "@fabula/contracts/assistant/settings";
import type { ReadableText } from "@fabula/contracts/reader";
import type { Position } from "@fabula/contracts/reader/reading";
import { defaultReaderSettings } from "@fabula/contracts/reader/settings";
import { ORPCError } from "@orpc/client";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { clearExpiredJournals } from "../src/features/reader/position/position-journal";
import { Route } from "../src/routes/read.$textId";
import { aText, createPositionServer } from "./reader-fakes";
import { renderPage } from "./render-page";

afterEach(() => {
  clearExpiredJournals(undefined);
});

const chapters = ["The castle", "The voyage", "The abbey", "The chase"];

const withContents = (changes: Partial<ReadableText> = {}) => {
  const text = aText(changes);

  return {
    ...text,
    outline: {
      ...text.outline,
      sections: chapters.map(() => ({ length: 1000 })),
      contents: chapters.map((title, section) => ({
        title,
        at: { section, offset: 0 },
      })),
    },
  };
};

function createLibrary() {
  const positions = createPositionServer(withContents());

  return {
    positions,
    client: {
      identity: {
        me: async () => ({ id: "session", user: { id: "reader" } }),
      },
      preferences: { get: async () => ({ revision: 2 }) },
      assistant: { settings: async () => defaultAssistantSettings },
      reader: {
        settings: async () => ({
          ...defaultReaderSettings,
          flow: "scrolled",
        }),
        text: () => positions.readText(),
        position: () => positions.read(),
        savePosition: ({
          digest,
          textId: _,
          ...update
        }: {
          digest: string;
          textId: string;
          operationId: string;
          expectedRevision: number | null;
          at: Position["at"];
        }) => positions.save(update, digest),
        section: async (input: { digest: string; section: number }) => {
          if (!positions.text) throw new ORPCError("NOT_FOUND");
          if (positions.text.digest !== input.digest) {
            throw new ORPCError("TEXT_VERSION_CHANGED");
          }
          return `<p>${input.digest}, section ${input.section}</p>`;
        },
        bookmarks: { list: async () => [] },
      },
    },
  };
}

const open = (library: ReturnType<typeof createLibrary>) =>
  renderPage({
    client: library.client,
    path: "/read/$textId",
    url: "/read/text-1",
    page: Route,
  });

async function goToChapter(name: string) {
  if (!screen.queryByRole("button", { name })) {
    await userEvent.click(screen.getByRole("button", { name: /^Contents/ }));
  }
  await userEvent.click(await screen.findByRole("button", { name }));
}

test("a jump lands in the new version of the text when only its files changed", async () => {
  const library = createLibrary();

  await open(library);
  expect(await screen.findByText("files-1, section 0")).toBeTruthy();

  library.positions.text = withContents({ digest: "files-2" });
  await goToChapter("The chase");

  expect(await screen.findByText("files-2, section 3")).toBeTruthy();
  expect(screen.queryByText(/Could not load these pages/)).toBeNull();
  expect(screen.queryByText("The text of this book changed")).toBeNull();
});

test("when the text itself changes, the book reopens where the server says and tells the reader", async () => {
  const library = createLibrary();

  library.positions.write({ section: 1, offset: 0 });
  await open(library);
  expect(await screen.findByText("files-1, section 1")).toBeTruthy();

  await goToChapter("The castle");
  await screen.findByText("files-1, section 0");
  library.positions.text = withContents({
    digest: "files-2",
    textDigest: "words-2",
  });
  await goToChapter("The chase");

  expect(await screen.findByText("files-2, section 1")).toBeTruthy();
  expect(await screen.findByText("The text of this book changed")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Continue here" }));
  expect(screen.queryByText("The text of this book changed")).toBeNull();
  expect(library.positions.position?.at).toEqual({ section: 1, offset: 0 });
});
