import type { LibraryEntry, LibraryRemoval } from "@fabula/contracts/library";
import { useRef } from "react";
import { useApp } from "../../app/context";
import { RemovalDialog, RemovalForm } from "../../shared/removal-dialog";
import { useOperation } from "../../shared/use-operation";
import type { EntryDialogController } from "./entry-dialog-controllers";
import { MissingEntry } from "./missing-entry";
import { describeEntry } from "./reading-state";

export function EntryRemovalDialog({
  controller,
  onRemoved,
}: {
  controller: EntryDialogController;
  onRemoved?: () => void;
}) {
  const { orpc } = useApp();

  return (
    <RemovalDialog<LibraryEntry>
      controller={controller}
      mutationKey={orpc.library.remove.key()}
      title="Remove from your library?"
      describe={({ work, rating }) =>
        `“${work.title}” by ${work.authors.join(", ")}${rating === null ? "" : " and your rating"} will be removed from your library.`
      }
    >
      {(entry) => (
        <EntryRemoval
          key={entry.id}
          entry={entry}
          onRemoved={() => {
            controller.close();
            onRemoved?.();
          }}
        />
      )}
    </RemovalDialog>
  );
}

function EntryRemoval({
  entry,
  onRemoved,
}: {
  entry: LibraryEntry;
  onRemoved: () => void;
}) {
  const { orpc } = useApp();
  const base = useRef(entry);
  const { run, conflict, isPending, isFailed, isMissing } = useOperation({
    send: (change: LibraryRemoval, operationId) =>
      orpc.library.remove.call({ ...change, operationId }),
    reload: () => orpc.library.detail.call({ id: entry.id }),
    affects: orpc.library.key(),
    derived: orpc.recommendations.key(),
    mutationKey: orpc.library.remove.key(),
  });

  if (isMissing) return <MissingEntry />;

  return (
    <RemovalForm
      action="remove"
      conflict={
        conflict &&
        `This entry changed to ${describeEntry(conflict)}. Confirm removal again.`
      }
      failure={isFailed ? "Could not remove this book. Try again." : null}
      isPending={isPending}
      onConfirm={() => {
        const { id, revision } = conflict ?? base.current;

        if (conflict) base.current = conflict;
        run({ id, expectedRevision: revision }, { onSaved: onRemoved });
      }}
    />
  );
}
