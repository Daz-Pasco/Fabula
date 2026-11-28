import type { ReadableText } from "@fabula/contracts/reader";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { Button } from "@fabula/ui/primitives/button";
import type { PagerDirection } from "@fabula/ui/primitives/pager";
import {
  type PopoverController,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import { ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { readingStatus } from "./reading-status";

export function ReaderFooter({
  text,
  place,
  contents,
  onTurn,
}: {
  text: ReadableText;
  place: TextPoint;
  contents: PopoverController | null;
  onTurn: (direction: PagerDirection) => void;
}) {
  const { title, percent } = readingStatus(text.outline, place);

  const chapter = title ?? text.title;

  return (
    <footer className="relative grid h-11 shrink-0 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 px-20 text-xs text-muted-foreground md:px-24">
      <Button
        variant="muted"
        size="icon-sm"
        aria-label="Previous"
        onClick={() => onTurn(-1)}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <p className="flex min-w-0 gap-2.5">
        {contents ? (
          <PopoverTrigger
            controller={contents}
            className="flex min-w-0 items-center gap-1 rounded-sm outline-none after:absolute after:inset-y-0 after:right-20 after:left-20 focus-visible:ring-3 focus-visible:ring-focus"
          >
            <span className="sr-only">Contents, </span>
            <span className="truncate">{chapter}</span>
            <ChevronUp aria-hidden="true" className="size-3 shrink-0" />
          </PopoverTrigger>
        ) : (
          <span className="truncate">{chapter}</span>
        )}
        <span className="shrink-0 tabular-nums">{percent}%</span>
      </p>
      <Button
        variant="muted"
        size="icon-sm"
        aria-label="Next"
        onClick={() => onTurn(1)}
        className="justify-self-end"
      >
        <ChevronRight aria-hidden="true" />
      </Button>
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-0.5 bg-primary/70 transition-[width] duration-300"
        style={{ width: `${percent}%` }}
      />
    </footer>
  );
}
