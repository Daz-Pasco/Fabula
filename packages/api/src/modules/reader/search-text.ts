import type { ReadableText, SearchResult } from "@fabula/contracts/reader";
import { maxMatches } from "@fabula/contracts/reader/limits";
import { plainText, wordsPattern } from "./match-words";
import { readSectionText } from "./text-store";

const context = 60;

const inOneLine = (text: string) => text.replace(/\s+/g, " ");

function excerptAround(text: string, start: number, end: number) {
  const before = text.slice(Math.max(start - context, 0), start);
  const after = text.slice(end, end + context);

  return {
    before: inOneLine(
      start > context ? before.replace(/^\S*\s/, "…") : before,
    ).trimStart(),
    found: inOneLine(text.slice(start, end)),
    after: inOneLine(
      end + context < text.length ? after.replace(/\s\S*$/, "…") : after,
    ).trimEnd(),
  };
}

export async function searchText(
  text: ReadableText,
  query: string,
  signal: AbortSignal,
): Promise<SearchResult> {
  const matches: SearchResult["matches"] = [];
  const pattern = wordsPattern(query);

  if (!pattern) return { matches, isPartial: false };

  for (const section of text.outline.sections.keys()) {
    signal.throwIfAborted();

    const content = await readSectionText(text, section);

    for (const { index, 0: words } of plainText(content).matchAll(pattern)) {
      if (matches.length === maxMatches) return { matches, isPartial: true };

      const end = index + words.length;

      matches.push({
        range: { section, start: index, end },
        excerpt: excerptAround(content, index, end),
      });
    }
  }

  return { matches, isPartial: false };
}
