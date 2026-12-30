import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type AssistantSettings,
  defaultAssistantSettings,
} from "@fabula/contracts/assistant/settings";
import type { ReadableText } from "@fabula/contracts/reader";
import type { Question } from "@fabula/contracts/reader/companion";
import { textFiles, textFolder } from "@fabula/env/reader";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { askModel } from "../src/modules/reader/companion/ask-model";
import { askReader } from "../src/modules/reader/companion/ask-reader";
import { searchText } from "../src/modules/reader/search-text";
import { UnavailableError } from "../src/platform/failures";

vi.mock("../src/modules/reader/companion/ask-model", async (original) => ({
  ...(await original<object>()),
  askModel: vi.fn(),
}));

const sections = [
  "The preface tells how the captain dies in the end.",
  "The captain left the harbour at dawn and the crew followed him out. The cook was the traitor all along.",
  "A note: the traitor hid the map in the galley.",
];
const limit = { section: 1, offset: 67 };

const text: ReadableText = {
  id: "text",
  digest: "digest",
  textDigest: "characters",
  title: "The harbour",
  authors: [],
  source: { kind: "personal", documentId: "document" },
  outline: {
    language: "en",
    start: { section: 1, offset: 0 },
    sections: sections.map(({ length }) => ({ length })),
    contents: [],
  },
};

const wholeSection = (section: number) => ({
  section,
  start: 0,
  end: sections[section]?.length ?? 0,
});

const ask = (
  question: Partial<Question>,
  settings: Partial<AssistantSettings> = {},
) =>
  askReader(
    text,
    { question: "What does it mean?", readTo: limit, ...question },
    { ...defaultAssistantSettings, ...settings },
    new AbortController().signal,
  );

const dataSent = () => vi.mocked(askModel).mock.calls.map(([{ data }]) => data);
const passagesSent = () => JSON.stringify(dataSent());

let root: string;

beforeAll(async () => {
  vi.stubEnv("FABULA_CHAT_ANTHROPIC_API_KEY", "synthetic");
  root = await mkdtemp(join(tmpdir(), "fabula-selection-"));
  vi.stubEnv("FABULA_READER_ROOT", root);

  const files = textFiles(join(textFolder(text.id), text.digest));

  await mkdir(files.sections, { recursive: true });
  await Promise.all(
    sections.map((words, index) =>
      writeFile(files.section(index), `<p>${words}</p>`),
    ),
  );
});

beforeEach(() => {
  vi.mocked(askModel).mockReset().mockResolvedValue({ claims: [] });
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true });
});

test("a long run of invisible characters does not stop a search", async () => {
  const hidden = { ...text, id: "hidden", outline: { ...text.outline } };
  const files = textFiles(join(textFolder(hidden.id), hidden.digest));

  hidden.outline.sections = [{ length: 0 }];
  await mkdir(files.sections, { recursive: true });
  await writeFile(
    files.section(0),
    `<p>The captain${"\u00AD".repeat(20_000)}stayed. The cap\u00ADtain left.</p>`,
  );

  const { matches } = await searchText(
    hidden,
    "captain left",
    new AbortController().signal,
  );

  expect(matches.map(({ excerpt }) => excerpt.found)).toEqual([
    "cap\u00ADtain left",
  ]);
});

test("a protected selection is cut where the reader is", async () => {
  await ask({ selection: wholeSection(1) });

  expect(askModel).toHaveBeenCalledOnce();
  expect(passagesSent()).toContain("the crew followed him out.");
  expect(passagesSent()).not.toContain("cook");
});

test.each([
  ["further on in the section", { ...wholeSection(1), start: limit.offset }],
  ["in a note after the page", wholeSection(2)],
])("a protected selection %s asks the model nothing", async (_, selection) => {
  expect(await ask({ selection })).toEqual({ status: "insufficient" });
  expect(askModel).not.toHaveBeenCalled();
});

test("a few selected words are explained with the page around them", async () => {
  const selection = { section: 1, start: 21, end: 28 };
  const quote = "The captain left the harbour at dawn";
  const claim = { passage: 1, quote, text: "The harbour is the port." };
  vi.mocked(askModel)
    .mockResolvedValueOnce({ claims: [claim] })
    .mockResolvedValueOnce({ verdicts: [{ claim: 1, supported: true }] });

  expect(await ask({ selection })).toEqual({
    status: "answered",
    claims: [
      {
        range: { section: 1, start: 0, end: quote.length },
        quote,
        text: claim.text,
      },
    ],
  });
  expect(dataSent()).toMatchObject([
    {
      selection: "harbour",
      passages: [{ number: 1, text: sections[1]?.slice(0, limit.offset) }],
    },
    {
      passages: [sections[1]?.slice(0, limit.offset)],
      claims: [{ number: 1, quote, text: claim.text }],
    },
  ]);
});

test.each(["study", "spoiler-free"] as const)(
  "a %s answer keeps what the passages support and stops where the reader is",
  async (mode) => {
    const quote = "The captain left the harbour at dawn";
    const kept = "The captain departed at dawn.";
    const propose = (passage: number) =>
      vi
        .mocked(askModel)
        .mockResolvedValueOnce({ mode, terms: ["captain", "harbour"] })
        .mockResolvedValueOnce({
          claims: [
            { passage, quote, text: kept },
            { passage, quote, text: "The captain had stolen the map." },
            { passage, quote, text: "The captain left alone." },
            { passage, quote: "Nothing was ever stolen.", text: "No quote" },
          ],
        })
        .mockResolvedValueOnce({
          verdicts: [
            { claim: 1, supported: true },
            { claim: 2, supported: false },
          ],
        });

    propose(1);
    expect(await ask({ question: "When did he leave?" })).toMatchObject({
      status: "answered",
      claims: [{ quote, text: kept }],
    });
    expect(askModel).toHaveBeenCalledTimes(3);
    expect(passagesSent()).not.toContain("traitor");

    propose(2);
    expect(
      await ask({ question: "When did he leave?" }, { avoidSpoilers: false }),
    ).toMatchObject({ status: "answered", claims: [{ quote, text: kept }] });
    expect(passagesSent()).toContain("traitor");
  },
);

test("the end is kept back only while there is story left to read", async () => {
  const askWith = (sections: { length: number }[]) =>
    askReader(
      { ...text, outline: { ...text.outline, sections } },
      { question: "Explain this.", readTo: limit, selection: wholeSection(1) },
      defaultAssistantSettings,
      new AbortController().signal,
    );

  await askWith(text.outline.sections);
  await askWith([...text.outline.sections, { length: 10_000 }]);

  const [finished, unfinished] = vi
    .mocked(askModel)
    .mock.calls.map(([{ instructions }]) => instructions.join("\n"));

  expect(finished).not.toContain("has not finished");
  expect(unfinished).toContain("has not finished");
});

test("an answer that loses every claim is written once more, without stray marks", async () => {
  const selection = wholeSection(1);
  const quote = "The captain left the harbour at dawn";
  const attempt = (text: string, supported: boolean) =>
    vi
      .mocked(askModel)
      .mockResolvedValueOnce({ claims: [{ passage: 1, quote, text }] })
      .mockResolvedValueOnce({ verdicts: [{ claim: 1, supported }] });

  attempt("The captain left alone.", false);
  attempt("The captain left at dawn.](placeholder)", true);

  expect(await ask({ selection })).toMatchObject({
    status: "answered",
    claims: [{ text: "The captain left at dawn." }],
  });
});

test("a model that fails is not taken for a book without an answer", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    vi.mocked(askModel).mockRejectedValue(new Error("quota"));
    await expect(ask({})).rejects.toThrow(UnavailableError);
  } finally {
    log.mockRestore();
  }
});
