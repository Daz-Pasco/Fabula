import type { ReadableText } from "@fabula/contracts/reader";
import type { Bookmark } from "@fabula/contracts/reader/reading";
import type { TextRange } from "@fabula/contracts/reader/text";
import { createDialogController } from "@fabula/ui/primitives/dialog";
import { useRef, useState } from "react";
import { LoadFailure } from "../../../shared/load-failure";
import { useOnline } from "../../../shared/use-online";
import { BookmarkRemovalDialog } from "./bookmark-removal-dialog";
import { BookmarkRow } from "./bookmark-row";
import { useRemoveBookmark } from "./use-bookmark-changes";
import { bookmarksOffline, useBookmarkFailure } from "./use-bookmark-failure";

const byAge = (a: Bookmark, b: Bookmark) =>
  b.createdAt.localeCompare(a.createdAt);

export function BookmarkList({
  text,
  bookmarks,
  isFailed,
  isRetrying,
  onRetry,
  onOpen,
}: {
  text: ReadableText;
  bookmarks: Bookmark[] | undefined;
  isFailed: boolean;
  isRetrying: boolean;
  onRetry: () => void;
  onOpen: (passage: TextRange) => void;
}) {
  const isOnline = useOnline();
  const list = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<readonly Bookmark[]>([]);
  const known = new Set(bookmarks?.map(({ id }) => id));
  const shown = [
    ...(bookmarks ?? []),
    ...editing.filter(({ id }) => !known.has(id)),
  ].toSorted(byAge);
  const removal = useRemoveBookmark(text.id);
  const showFailure = useBookmarkFailure();
  const [confirmation] = useState(() => createDialogController<Bookmark>());

  function edit(bookmark: Bookmark, isEditing: boolean) {
    removal.dismiss();
    setEditing((current) => [
      ...current.filter(({ id }) => id !== bookmark.id),
      ...(isEditing ? [bookmark] : []),
    ]);

    if (!isEditing && !known.has(bookmark.id)) list.current?.focus();
  }

  function remove(bookmark: Bookmark) {
    if (bookmark.note) {
      void confirmation.open({ payload: bookmark });
      return;
    }

    const { id, revision } =
      removal.conflict?.id === bookmark.id ? removal.conflict : bookmark;

    removal.run(
      { id, expectedRevision: revision },
      {
        onSaved: () => list.current?.focus(),
        onFailed: () =>
          showFailure("Could not delete the bookmark. Try again."),
      },
    );
  }

  return (
    <div
      ref={list}
      tabIndex={-1}
      className="min-h-0 flex-1 overflow-y-auto outline-none"
    >
      {isOnline ? null : (
        <p role="status" className="border-b p-4 text-xs text-muted-foreground">
          {bookmarksOffline}
        </p>
      )}
      {shown.length ? (
        <ul className="flex flex-col divide-y">
          {shown.map((bookmark) => (
            <BookmarkRow
              key={bookmark.id}
              text={text}
              bookmark={bookmark}
              isDeleted={bookmarks !== undefined && !known.has(bookmark.id)}
              isRemoving={removal.isPending}
              changed={
                removal.conflict?.id === bookmark.id ? removal.conflict : null
              }
              isEditing={editing.some(({ id }) => id === bookmark.id)}
              onEdit={(isEditing) => edit(bookmark, isEditing)}
              onOpen={() => onOpen(bookmark.range)}
              onRemove={() => remove(bookmark)}
            />
          ))}
        </ul>
      ) : bookmarks ? (
        <p className="p-4 text-xs text-muted-foreground">
          Use Bookmark to save your place or select a passage in the text.
        </p>
      ) : null}
      {!bookmarks && isFailed ? (
        <div className="p-4">
          <LoadFailure
            message="Could not load your bookmarks."
            isRetrying={isRetrying}
            onRetry={onRetry}
          />
        </div>
      ) : null}
      <BookmarkRemovalDialog
        controller={confirmation}
        textId={text.id}
        onRemoved={() => list.current?.focus()}
      />
    </div>
  );
}
