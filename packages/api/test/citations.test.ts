import { expect, test } from "vitest";
import { collectPassages } from "../src/modules/reader/companion/collect-passages";
import { findCitations } from "../src/modules/reader/companion/find-citations";

test.each([
  ["It cost $50.", "$5"],
  ["The building was unfinished.", "unfin"],
  ["Balance: -5 euros.", "5"],
])("a selection cannot make %s prove %s by truncation", async (text, quote) => {
  const offset = text.indexOf(quote);
  const passages = await collectPassages(
    {
      sections: [{}],
      readText: async () => ({ text }),
    },
    {
      from: { section: 0, offset },
      to: { section: 0, offset: offset + quote.length },
    },
    new AbortController().signal,
  );
  expect(
    findCitations(passages, [{ passage: 1, quote, text: "Incorrect" }]),
  ).toEqual([]);
});

test("a clipped word does not invalidate a complete quote in the same selection", async () => {
  const text = "The market set a price of $50.";
  const passages = await collectPassages(
    { sections: [{}], readText: async () => ({ text }) },
    {
      from: { section: 0, offset: 1 },
      to: { section: 0, offset: text.length - 2 },
    },
    new AbortController().signal,
  );
  expect(
    findCitations(passages, [
      { passage: 1, quote: "market set a price", text: "Correct" },
      { passage: 1, quote: "a price of $5", text: "Incorrect" },
    ]),
  ).toMatchObject([{ quote: "market set a price", text: "Correct" }]);
});
