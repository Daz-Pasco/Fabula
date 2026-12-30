import type { PersonalDocument } from "@fabula/contracts/reader";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@fabula/ui/primitives/dropdown-menu";
import { buttonVariants } from "@fabula/ui/variants/button";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { DocumentDialogControllers } from "./document-dialog-controllers";
import { isInProgress } from "./documents-query";

export function DocumentActions({
  document,
  dialogs,
}: {
  document: PersonalDocument;
  dialogs: DocumentDialogControllers;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${document.title}`}
        className={buttonVariants({ variant: "muted", size: "icon-sm" })}
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          disabled={isInProgress(document)}
          onSelect={() => void dialogs.rename.open({ payload: document })}
        >
          <Pencil aria-hidden="true" />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => void dialogs.remove.open({ payload: document })}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
