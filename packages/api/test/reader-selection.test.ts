import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ReadableText } from "@fabula/contracts/reader";
import type { Question } from "@fabula/contracts/reader/companion";
import { textFiles, textFolder } from "@fabula/env/reader";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { askModel } from "../src/modules/reader/companion/ask-model";
import { askReader } from "../src/modules/reader/companion/ask-reader";
import { searchText } from "../src/modules/reader/search-text";

vi.mock("../src/modules/reader/companion/ask-model", async (original) => ({
  ...(await original<object>()),
  askModel: vi.fn(),
}));

const decisions = vi.fn<typeof fetch>();
const probability = (value: number) =>
  Response.json({
    answers: [{ name: "supported", type: "predicate", probability: value }],
    usage: { input_tokens: 40, output_tokens: 0, total_tokens: 40 },
  });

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

const ask = (question: Partial<Question>) =>
  askReader(
    text,
    {
      mode: "passage",
      action: "ask",
      question: "What does it mean?",
      readTo: limit,
      protect: true,
      ...question,
    },
    new AbortController().signal,
  );

const dataSent = () => vi.mocked(askModel).mock.calls.map(([{ data }]) => data);
const passagesSent = () => JSON.stringify(dataSent());

let root: string;

beforeAll(async () => {
  vi.stubEnv("FABULA_CHAT_OPENAI_API_KEY", "synthetic");
  vi.stubGlobal("fetch", decisions);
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
  decisions.mockReset().mockImplementation(async () => probability(0));
  vi.mocked(askModel).mockReset().mockResolvedValue({ claims: [] });
});

afterAll(async () => {
  vi.unstubAllGlobals();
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

  expect(
    await ask({ action: "find", selection: wholeSection(1) }),
  ).toMatchObject({
    passages: [
      {
        range: { section: 1, start: 0, end: limit.offset },
        quote: sections[1]?.slice(0, limit.offset),
      },
    ],
  });
});

test.each([
  ["further on in the section", { ...wholeSection(1), start: limit.offset }],
  ["in a note after the page", wholeSection(2)],
])("a protected selection %s asks the model nothing", async (_, selection) => {
  for (const action of ["ask", "find"] as const) {
    expect(await ask({ action, selection })).toEqual({
      status: "insufficient",
    });
  }

  expect(askModel).not.toHaveBeenCalled();
});

test.each(["study", "passage", "custom", "spoiler-free"] as const)(
  "a real quote alone cannot prove a generated statement in %s",
  async (mode) => {
    const quote = "The captain left the harbour at dawn";
    const invented = "The captain had stolen the map.";
    function propose(passage: number) {
      if (mode !== "passage") {
        vi.mocked(askModel).mockResolvedValueOnce({
          terms: ["captain", "harbour"],
        });
      }
      vi.mocked(askModel).mockResolvedValueOnce({
        claims: [
          { passage, quote, text: invented },
          { passage, quote: "Nothing was ever stolen.", text: "Wrong quote" },
        ],
      });
    }
    const question = {
      mode,
      selection: wholeSection(1),
      question: "When did the captain leave?",
    };
    propose(1);
    const answer = await ask({ ...question, protect: true });
    expect(dataSent().at(-1)).toMatchObject({
      passages: [{ number: 1, text: expect.stringContaining(quote) }],
    });
    expect(answer).toMatchObject({
      status: "answered",
      claims: [
        {
          quote: sections[1]?.slice(0, limit.offset),
          text: null,
          support: "unproven",
        },
      ],
    });
    expect(passagesSent()).not.toContain("traitor");

    if (mode !== "spoiler-free") {
      const passage = mode === "passage" ? 1 : 2;
      propose(passage);
      expect(await ask({ ...question, protect: false })).toMatchObject({
        status: "answered",
        claims: [{ quote, text: invented, support: "unchecked" }],
      });
      expect(dataSent().at(-1)).toMatchObject({
        passages: expect.arrayContaining([
          { number: passage, text: expect.stringContaining(quote) },
        ]),
      });
    }
  },
);

test("a recap shows only verified sentences, even if protection is unchecked in the request", async () => {
  const quote =
    "The captain left the harbour at dawn and the crew followed him out.";
  const sentence = "The captain departed at dawn.";
  vi.mocked(askModel)
    .mockResolvedValueOnce({ terms: ["captain"] })
    .mockResolvedValueOnce({
      claims: [`${sentence} The captain left to escape.`, "He returned."].map(
        (text) => ({ passage: 1, quote, text }),
      ),
    });
  decisions
    .mockResolvedValueOnce(probability(0.95))
    .mockResolvedValueOnce(probability(0.94))
    .mockResolvedValueOnce(new Response(null, { status: 403 }));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(await ask({ mode: "spoiler-free", protect: false })).toMatchObject({
      status: "answered",
      claims: [
        { quote, text: sentence, support: "verified" },
        { quote, text: null, support: "unproven" },
        { quote, text: null, support: "unchecked" },
      ],
    });
    expect(decisions).toHaveBeenCalledTimes(3);
    expect(decisions.mock.calls[0]?.[1]?.body).not.toContain("escape");
    expect(
      JSON.stringify([...dataSent(), ...decisions.mock.calls]),
    ).not.toContain("traitor");
  } finally {
    log.mockRestore();
  }
});
