import type { Evidence } from "@fabula/contracts/reader/companion";
import { quoteLength } from "@fabula/contracts/reader/limits";
import { plainText, wordsPattern } from "../match-words";
import { sentences } from "../sentences";
import type { ProposedClaim } from "./answer-question";
import { endOfAttribution, followedLines, pastNote } from "./attribution";
import type { Passage } from "./collect-passages";
import { limits } from "./limits";
import { afterQuote, edges, isWhole } from "./quote-limits";

export type CitedClaim = Evidence & { text: string | null };

function withContext(
  { text, range, noteStarts, limits }: Passage,
  match: { start: number; end: number },
) {
  const parts = [...sentences(text)].filter(
    ({ start, end }) => end > match.start && start < match.end,
  );
  const first = parts[0];
  const last = parts.at(-1);
  if (!first || !last) return null;

  const isNote = (at: number) => noteStarts?.has(range.start + at) ?? false;
  const start = first.start;
  let end = text.slice(0, last.end).trimEnd().length;
  let line: number | undefined;

  function showOnly(line: number) {
    const from = start < limits.from ? match.start : start;

    return line - from <= quoteLength
      ? { start: from, end: line, isComplete: false }
      : null;
  }

  for (const next of followedLines(text, isNote, limits.cutAfter)) {
    if (next <= match.start) continue;
    if (next > end) break;

    line = next;
    const attribution = endOfAttribution(text, line, isNote);

    if (attribution === null) return showOnly(line);
    if (match.end <= pastNote(text, attribution, isNote)) end = attribution;
  }

  const isUnfinished =
    line !== undefined && /[\p{L}\p{Pd},;:]\p{Cf}*$/u.test(text);
  const isCut = end === text.length && (limits.cutAfter || isUnfinished);
  const isAllowed =
    start >= limits.from && end <= limits.to && end - start <= quoteLength;

  if (line !== undefined && (isCut || !isAllowed)) return showOnly(line);
  if (!isAllowed) return null;

  return {
    start,
    end,
    isComplete: !isCut && !(start === 0 && limits.cutBefore),
  };
}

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
  includeContext = false,
): CitedClaim[] {
  return proposed
    .flatMap<CitedClaim>(({ passage: number, quote, text }) => {
      const passage = passages[number - 1];
      if (!passage) return [];
      const match = findQuote(passage, quote);
      if (!match) return [];

      const found = includeContext
        ? withContext(passage, match)
        : { ...match, isComplete: true };
      if (!found) return [];

      const { section, start } = passage.range;

      const evidence = {
        quote: passage.text.slice(found.start, found.end),
        range: { section, start: start + found.start, end: start + found.end },
      };
      if (!includeContext) return { ...evidence, text };
      if (!found.isComplete) return { ...evidence, text: null };

      return Array.from(sentences(text), ({ start, end }) => ({
        ...evidence,
        text: text.slice(start, end).trim(),
      }));
    })
    .slice(0, limits.claims);
}
