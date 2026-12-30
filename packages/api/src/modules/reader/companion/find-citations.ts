import type { Claim } from "@fabula/contracts/reader/companion";
import { plainText, wordsPattern } from "../match-words";
import type { ProposedClaim } from "./answer-question";
import type { Passage } from "./collect-passages";
import { afterQuote, edges, isWhole } from "./quote-limits";

const strayEnding = /(?<=[.!?…]["'”’»]?)\s*[[\]`].*$/su;

function* findWords(text: string, words: string) {
  const pattern = wordsPattern(words);

  if (!pattern) return;

  const ahead = new RegExp(`(?=(${pattern.source}))`, pattern.flags);

  for (const { index, 1: found = "" } of text.matchAll(ahead)) {
    yield { start: index, words: found };
  }
}

function findQuote(
  { text, range, noteStarts, limits }: Passage,
  quote: string,
) {
  const plain = plainText(text);

  for (const { start, words } of findWords(plain, quote.replace(edges, ""))) {
    const end = start + words.length;
    if (start < limits.from || end > limits.to) continue;

    const after = afterQuote(plain.slice(end), range.start + end, noteStarts);

    if (isWhole(plain.slice(0, start), words, after)) {
      const closing = /^[.!?…]*/.exec(text.slice(end));

      return { start, end: end + (closing?.[0].length ?? 0) };
    }
  }

  return null;
}

export function findCitations(
  passages: readonly Passage[],
  proposed: readonly ProposedClaim[],
): Claim[] {
  return proposed.flatMap(({ passage: number, quote, text }) => {
    const passage = passages[number - 1];
    const found = passage && findQuote(passage, quote);
    if (!found) return [];

    const { section, start } = passage.range;

    return {
      text: text.replace(strayEnding, ""),
      quote: passage.text.slice(found.start, found.end),
      range: { section, start: start + found.start, end: start + found.end },
    };
  });
}
