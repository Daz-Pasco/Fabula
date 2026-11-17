import type { LibraryEntry } from "@fabula/contracts/library";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@fabula/ui/primitives/dropdown-menu";
import { buttonVariants } from "@fabula/ui/variants/button";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { bookName } from "../../shared/books/book-name";
import type { EntryDialogControllers } from "./entry-dialog-controllers";

export function RowActions({
  entry,
  dialogs,
}: {
  entry: LibraryEntry;
  dialogs: EntryDialogControllers;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${bookName(entry.work)}`}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={() => void dialogs.update.open({ payload: entry })}
        >
          <Pencil aria-hidden="true" />
          Update reading status
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => void dialogs.remove.open({ payload: entry })}
        >
          <Trash2 aria-hidden="true" />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
