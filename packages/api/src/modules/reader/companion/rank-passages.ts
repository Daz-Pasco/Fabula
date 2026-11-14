import { setImmediate } from "node:timers/promises";
import MiniSearch from "minisearch";
import { comparableText } from "../match-words";
import type { Passage } from "./collect-passages";
import { commonWords } from "./common-words";

const passagesAtOnce = 100;

function toTerm(word: string) {
  const term = comparableText(word).toLowerCase();

  return commonWords.has(term) ? null : term;
}

export async function rankPassages(
  passages: readonly Passage[],
  words: readonly string[],
  signal: AbortSignal,
) {
  const index = new MiniSearch({
    fields: ["text"],
    processTerm: toTerm,
    searchOptions: { prefix: (term) => term.length > 3 },
  });

  for (let start = 0; start < passages.length; start += passagesAtOnce) {
    index.addAll(
      passages
        .slice(start, start + passagesAtOnce)
        .map(({ text }, place) => ({ id: start + place, text })),
    );
    await setImmediate();
    signal.throwIfAborted();
  }

  return index
    .search(words.join(" "))
    .flatMap(({ id }) => passages[Number(id)] ?? []);
}
