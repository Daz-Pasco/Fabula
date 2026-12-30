import type { WorkSummary } from "@fabula/contracts/catalog";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { toast } from "@fabula/ui/primitives/toaster";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState } from "react";
import { bookName } from "../../shared/books/book-name";
import { type Addition, useAddBook } from "./use-add-book";

const add = <Bookmark aria-hidden="true" />;
const icons = {
  ready: add,
  adding: <Bookmark aria-hidden="true" className="animate-pulse" />,
  failed: add,
  saved: <BookmarkCheck aria-hidden="true" className="text-link" />,
};

const labels: Record<Addition, string> = {
  ready: "Want to read",
  adding: "Adding…",
  failed: "Try again",
  saved: "In your library",
};

export function SaveBookButton({
  work,
  isSaved,
}: {
  work: WorkSummary;
  isSaved: boolean;
}) {
  const { state, add } = useAddBook({ workId: work.id, isSaved });
  const [wasPressed, setWasPressed] = useState(false);

  return (
    <>
      <Tooltip delay={160}>
        <TooltipTrigger
          render={
            <Button
              aria-label={`${labels[state]}: ${bookName(work)}`}
              variant="muted"
              size="icon-sm"
              disabled={state === "saved" || state === "adding"}
              focusableWhenDisabled
              className="relative active:scale-95 data-disabled:opacity-100 pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
              onClick={() => {
                setWasPressed(true);
                add(() => toast.error("Could not add this book. Try again."));
              }}
            />
          }
        >
          <Swap state={state} options={icons} />
        </TooltipTrigger>
        <TooltipContent>{labels[state]}</TooltipContent>
      </Tooltip>
      <span role="status" className="sr-only">
        {wasPressed && state === "saved" ? "Added to your library" : null}
      </span>
    </>
  );
}
