// @vitest-environment jsdom
import "./setup";
import type { ReadableText } from "@fabula/contracts/reader";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { openPosition } from "../src/features/reader/position/open-position";
import { clearExpiredJournals } from "../src/features/reader/position/position-journal";
import { aText, createPositionServer } from "./reader-fakes";

type Server = ReturnType<typeof createPositionServer>;

const newFiles = { digest: "files-2" };
const here = (section: number, offset: number) => ({ section, offset });

function openBook(server: Server, text: ReadableText, saved = server.position) {
  const seen = { conflict: vi.fn(), lost: vi.fn(), saved: vi.fn() };
  const { opening, sync } = openPosition({
    sessionId: "session",
    text,
    saved,
    save: server.save,
    read: server.read,
    renew: server.readText,
    onSaved: seen.saved,
    onConflict: seen.conflict,
    onLost: seen.lost,
  });

  return { opening, sync, seen, close: sync.start() };
}

const wait = (milliseconds: number) =>
  vi.advanceTimersByTimeAsync(milliseconds);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  clearExpiredJournals(undefined);
});

test("a new version with the same words gets the latest place", async () => {
  const server = createPositionServer();
  const page = openBook(server, aText());

  await wait(3_000);
  server.text = aText(newFiles);
  page.sync.move(here(1, 10));
  await wait(3_000);
  page.sync.move(here(1, 20));
  await wait(6_000);

  expect(server.position?.at).toEqual(here(1, 20));
  expect(server.saves.at(-1)?.digest).toBe("files-2");
  expect(page.seen.lost).not.toHaveBeenCalled();
  expect(page.seen.conflict).not.toHaveBeenCalled();
});

test("an uncertain save is settled as it was sent before the new place leaves", async () => {
  const server = createPositionServer();
  const page = openBook(server, aText());

  server.losesAnswers = 1;
  await wait(3_000);
  expect(server.position?.revision).toBe(1);

  server.text = aText(newFiles);
  page.sync.follow(server.text);
  page.sync.move(here(2, 5));
  await wait(20_000);

  const [first, again, next] = server.saves;

  expect(again).toEqual(first);
  expect(next).toMatchObject({
    digest: "files-2",
    expectedRevision: 1,
    at: here(2, 5),
  });
  expect(server.position).toMatchObject({ at: here(2, 5), revision: 2 });
  expect(page.seen.conflict).not.toHaveBeenCalled();
});

test("a place saved elsewhere is still the reader's choice after a new version", async () => {
  const server = createPositionServer();
  const page = openBook(server, aText());

  await wait(3_000);
  server.text = aText(newFiles);
  server.write(here(2, 500));
  page.sync.move(here(1, 10));
  await wait(10_000);

  expect(page.seen.conflict).toHaveBeenCalledExactlyOnceWith(server.position);
  expect(server.position?.at).toEqual(here(2, 500));
});

test.each(["accept", "refuse"] as const)(
  "after choosing to %s the other place, the reader goes on from the page",
  async (choice) => {
    const server = createPositionServer();
    const page = openBook(server, aText());
    const elsewhere = server.write(here(0, 500));

    page.sync.move(here(1, 10));
    await wait(3_000);
    expect(page.seen.conflict).toHaveBeenCalledExactlyOnceWith(elsewhere);

    page.sync[choice](elsewhere);
    await wait(5_000);
    page.sync.move(here(1, 20));
    await wait(5_000);
    expect(server.position?.at).toEqual(here(1, 20));
    expect(page.seen.conflict).toHaveBeenCalledOnce();
  },
);
