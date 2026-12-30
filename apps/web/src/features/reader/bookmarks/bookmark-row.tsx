import type { ReadableText } from "@fabula/contracts/reader";
import { entryAt } from "@fabula/contracts/reader/outline";
import type { Bookmark } from "@fabula/contracts/reader/reading";
import { Button } from "@fabula/ui/primitives/button";
import { Bookmark as BookmarkIcon, Trash2 } from "lucide-react";
import { useRef } from "react";
import { NoteForm } from "./note-form";

export function BookmarkRow({
  text,
  bookmark,
  isDeleted,
  isRemoving,
  changed,
  isEditing,
  onEdit,
  onOpen,
  onRemove,
}: {
  text: ReadableText;
  bookmark: Bookmark;
  isDeleted: boolean;
  isRemoving: boolean;
  changed: Bookmark | null;
  isEditing: boolean;
  onEdit: (isEditing: boolean) => void;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const { range, quote, note } = bookmark;
  const place = { section: range.section, offset: range.start };
  const title = entryAt(text.outline, place)?.title ?? text.title;
  const opening = quote.trim().split(/\s+/, 8).join(" ");

  function closeForm() {
    opener.current?.focus();
    onEdit(false);
  }

  return (
    <li className="flex flex-col gap-1.5 px-3 py-3">
      <button
        ref={opener}
        type="button"
        onClick={onOpen}
        className="flex w-full items-start gap-2 rounded-sm text-left text-sm font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-focus"
      >
        <BookmarkIcon
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
        />
        <span className="min-w-0 wrap-anywhere">{title}</span>
      </button>
      {quote.trim() ? (
        <p className="line-clamp-2 pl-5.5 text-xs text-muted-foreground">
          “{quote}”
        </p>
      ) : null}
      {isEditing ? (
        <NoteForm
          textId={text.id}
          bookmark={bookmark}
          isDeleted={isDeleted}
          onClose={closeForm}
        />
      ) : (
        <>
          {note ? (
            <p className="ml-5.5 border-l-2 border-primary/40 pl-2 text-xs wrap-anywhere text-foreground">
              {note}
            </p>
          ) : null}
          {changed ? (
            <p role="alert" className="pl-5.5 text-xs text-destructive">
              {changed.note
                ? `This note changed to “${changed.note}”.`
                : "This note was removed."}{" "}
              Delete again to confirm.
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2 pl-4">
            <Button variant="muted" size="xs" onClick={() => onEdit(true)}>
              {note ? "Edit note" : "Add note"}
            </Button>
            <Button
              variant="muted"
              size="icon-xs"
              aria-label={`Delete bookmark in ${title}${opening && `, “${opening}”`}`}
              disabled={isRemoving}
              onClick={onRemove}
              className="hover:text-destructive-text"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
