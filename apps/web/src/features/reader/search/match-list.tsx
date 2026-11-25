import type { SearchResult } from "@fabula/contracts/reader";
import { maxMatches } from "@fabula/contracts/reader/limits";
import { entryAt, type Outline } from "@fabula/contracts/reader/outline";
import type { TextRange } from "@fabula/contracts/reader/text";

export function MatchList({
  outline,
  result: { matches, isPartial },
  onOpen,
}: {
  outline: Outline;
  result: SearchResult;
  onOpen: (passage: TextRange) => void;
}) {
  return (
    <>
      <ul className="flex flex-col divide-y">
        {matches.map(({ range, excerpt }) => (
          <li key={`${range.section}.${range.start}`}>
            <button
              type="button"
              onClick={() => onOpen(range)}
              className="flex w-full flex-col gap-1 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-inset"
            >
              <span className="text-xs font-medium empty:hidden">
                {
                  entryAt(outline, {
                    section: range.section,
                    offset: range.start,
                  })?.title
                }
              </span>
              <span className="line-clamp-3 text-xs text-muted-foreground">
                {excerpt.before}
                <mark className="rounded-xs bg-[#facc15] px-0.5 font-medium text-[#171717]">
                  {excerpt.found}
                </mark>
                {excerpt.after}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {isPartial ? (
        <p className="border-t px-3 py-2 text-2xs text-muted-foreground">
          Showing the first {maxMatches} matches.
        </p>
      ) : null}
    </>
  );
}
