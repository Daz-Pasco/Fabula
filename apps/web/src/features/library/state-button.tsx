import type { LibraryEntry } from "@fabula/contracts/library";
import { DialogTrigger } from "@fabula/ui/primitives/dialog";
import { cn } from "@fabula/ui/utils/cn";
import { badgeVariants } from "@fabula/ui/variants/badge";
import { Pencil } from "lucide-react";
import { bookName } from "../../shared/books/book-name";
import type { EntryDialogController } from "./entry-dialog-controllers";
import { RatingMark } from "./rating-mark";
import { readingStateLabels, readingStateVariants } from "./reading-state";

export function StateButton({
  entry,
  controller,
}: {
  entry: LibraryEntry;
  controller: EntryDialogController;
}) {
  return (
    <DialogTrigger
      controller={controller}
      payload={entry}
      className="group/state flex max-w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-focus"
    >
      <span
        className={cn(
          badgeVariants({
            variant: readingStateVariants[entry.state],
            shape: "pill",
          }),
          "h-6 gap-1.5 px-2.5",
        )}
      >
        {readingStateLabels[entry.state]}
        <Pencil
          aria-hidden="true"
          className="opacity-60 transition-opacity group-hover/state:opacity-100"
        />
      </span>
      <RatingMark rating={entry.rating} />
      <span className="sr-only">. Update {bookName(entry.work)}</span>
    </DialogTrigger>
  );
}
