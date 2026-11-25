import type { Bookmark } from "@fabula/contracts/reader/reading";
import type { createDialogController } from "@fabula/ui/primitives/dialog";
import { useRef } from "react";
import { useApp } from "../../../app/context";
import { RemovalDialog, RemovalForm } from "../../../shared/removal-dialog";
import { useRemoveBookmark } from "./use-bookmark-changes";

export function BookmarkRemovalDialog({
  controller,
  textId,
  onRemoved,
}: {
  controller: ReturnType<typeof createDialogController<Bookmark>>;
  textId: string;
  onRemoved: () => void;
}) {
  const { orpc } = useApp();

  return (
    <RemovalDialog<Bookmark>
      controller={controller}
      mutationKey={orpc.reader.bookmarks.remove.key()}
      title="Delete this bookmark?"
      describe={({ note }) => `Your note “${note}” will be deleted with it.`}
    >
      {(bookmark) => (
        <BookmarkRemoval
          key={bookmark.id}
          textId={textId}
          bookmark={bookmark}
          onRemoved={() => {
            controller.close();
            onRemoved();
          }}
        />
      )}
    </RemovalDialog>
  );
}

function BookmarkRemoval({
  textId,
  bookmark,
  onRemoved,
}: {
  textId: string;
  bookmark: Bookmark;
  onRemoved: () => void;
}) {
  const base = useRef(bookmark);
  const { run, conflict, isPending, isFailed } = useRemoveBookmark(textId);

  return (
    <RemovalForm
      action="delete"
      conflict={
        conflict &&
        `${conflict.note ? `This note changed to “${conflict.note}”.` : "This note was removed."} Delete again to confirm.`
      }
      failure={isFailed ? "Could not delete the bookmark. Try again." : null}
      isPending={isPending}
      onConfirm={() => {
        const { id, revision } = conflict ?? base.current;

        if (conflict) base.current = conflict;
        run({ id, expectedRevision: revision }, { onSaved: onRemoved });
      }}
    />
  );
}
