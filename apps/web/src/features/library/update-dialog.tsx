import type { LibraryEntry } from "@fabula/contracts/library";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@fabula/ui/primitives/dialog";
import { useApp } from "../../app/context";
import { BookCover } from "../../shared/books/book-cover";
import { useStayWhileSending } from "../../shared/use-stay-while-sending";
import type { EntryDialogController } from "./entry-dialog-controllers";
import { EntryForm } from "./entry-form";

export function UpdateDialog({
  controller,
}: {
  controller: EntryDialogController;
}) {
  const { orpc } = useApp();

  return (
    <Dialog
      controller={controller}
      onOpenChange={useStayWhileSending(orpc.library.update.key())}
    >
      <DialogContent<LibraryEntry> className="data-nested-open:opacity-0 sm:max-w-md">
        {({ payload: entry }) =>
          entry ? (
            <>
              <div className="flex items-center gap-4">
                <BookCover
                  work={entry.work}
                  copy
                  size="small"
                  className="w-16 shrink-0"
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <DialogTitle className="line-clamp-3">
                    {entry.work.title}
                  </DialogTitle>
                  <DialogDescription className="line-clamp-2 pr-8">
                    {entry.work.authors.join(", ")}
                  </DialogDescription>
                </div>
              </div>
              <EntryForm
                key={entry.id}
                entry={entry}
                onDone={() => controller.close()}
              />
            </>
          ) : null
        }
      </DialogContent>
    </Dialog>
  );
}
