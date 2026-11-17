import type { LibraryEntry } from "@fabula/contracts/library";
import { BookCard } from "../../shared/books/book-card";
import { BookGrid } from "../../shared/books/book-grid";
import { useFlyingWork } from "../../shared/books/use-flying-work";
import type { EntryDialogController } from "./entry-dialog-controllers";
import { StateButton } from "./state-button";

export function LibraryGrid({
  entries,
  isPending,
  updateDialog,
}: {
  entries: LibraryEntry[];
  isPending: boolean;
  updateDialog: EntryDialogController;
}) {
  const flyingWork = useFlyingWork();

  return (
    <BookGrid isPending={isPending}>
      {entries.map((entry, index) => (
        <BookCard
          key={entry.id}
          work={entry.work}
          index={index}
          flies={entry.work.id === flyingWork}
          caption={<StateButton entry={entry} controller={updateDialog} />}
        />
      ))}
    </BookGrid>
  );
}
