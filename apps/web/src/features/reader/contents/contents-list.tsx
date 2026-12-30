import type { ReadableText } from "@fabula/contracts/reader";
import { type ContentsEntry, entryAt } from "@fabula/contracts/reader/outline";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { cn } from "@fabula/ui/utils/cn";
import { listItemVariants } from "@fabula/ui/variants/list-item";

function bringIntoView(entry: Element | null) {
  entry?.scrollIntoView({ block: "center", behavior: "instant" });
}

interface Entries {
  entries: readonly ContentsEntry[];
  current: ContentsEntry | undefined;
  onOpen: (place: TextPoint) => void;
}

export function ContentsList({
  outline,
  place,
  onOpen,
}: {
  outline: ReadableText["outline"];
  place: TextPoint;
  onOpen: (place: TextPoint) => void;
}) {
  return outline.contents.length ? (
    <Branch
      entries={outline.contents}
      current={entryAt(outline, place)}
      onOpen={onOpen}
    />
  ) : (
    <p className="p-2 text-xs text-muted-foreground">No table of contents.</p>
  );
}

function Branch({
  entries,
  current,
  onOpen,
  isInner = false,
}: Entries & { isInner?: boolean }) {
  return (
    <ul className={cn("flex flex-col gap-0.5", isInner && "mt-0.5 pl-3")}>
      {entries.map((entry) => (
        <li key={`${entry.at.section}.${entry.at.offset} ${entry.title}`}>
          <button
            type="button"
            ref={entry === current ? bringIntoView : undefined}
            aria-current={entry === current ? "location" : undefined}
            onClick={() => onOpen({ ...entry.at })}
            className={listItemVariants({
              active: entry === current,
              className: "h-auto min-h-8 w-full py-1.5 text-left",
            })}
          >
            {entry.title}
          </button>
          {entry.entries?.length ? (
            <Branch
              entries={entry.entries}
              current={current}
              onOpen={onOpen}
              isInner
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
