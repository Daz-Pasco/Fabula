import { noteLength } from "@fabula/contracts/reader/limits";
import type { Bookmark } from "@fabula/contracts/reader/reading";
import { Button } from "@fabula/ui/primitives/button";
import { Input } from "@fabula/ui/primitives/input";
import { toast } from "@fabula/ui/primitives/toaster";
import { useEffect, useRef, useState } from "react";
import { useEditNote } from "./use-bookmark-changes";
import { useBookmarkFailure } from "./use-bookmark-failure";

export function NoteForm({
  textId,
  bookmark,
  isDeleted,
  onClose,
}: {
  textId: string;
  bookmark: Bookmark;
  isDeleted: boolean;
  onClose: () => void;
}) {
  const [note, setNote] = useState(bookmark.note ?? "");
  const base = useRef(bookmark);
  const input = useRef<HTMLInputElement>(null);
  const { conflict, isPending, run } = useEditNote(textId);
  const showFailure = useBookmarkFailure();

  useEffect(() => input.current?.focus(), []);

  function save() {
    const current = conflict ?? base.current;

    base.current = current;
    run(
      { id: current.id, expectedRevision: current.revision, note: note.trim() },
      {
        onSaved: () => {
          toast.success("Bookmark note saved");
          onClose();
        },
        onFailed: () => showFailure("Could not save the note. Try again."),
      },
    );
  }

  return (
    <form
      className="flex flex-col gap-1.5 pl-5.5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Input
        ref={input}
        aria-label="Reading note"
        value={note}
        maxLength={noteLength}
        readOnly={isPending}
        onValueChange={setNote}
        placeholder="Add a reading note…"
      />
      {isDeleted ? (
        <p role="alert" className="text-xs text-destructive">
          This bookmark was deleted while you were editing. Copy your note to
          keep it.
        </p>
      ) : conflict ? (
        <p role="alert" className="text-xs text-destructive">
          {conflict.note
            ? `This note changed to “${conflict.note}” while you were editing.`
            : "This note was removed while you were editing."}{" "}
          Save again to replace it.
        </p>
      ) : null}
      <div className="flex gap-1">
        <Button type="submit" size="xs" disabled={isPending || isDeleted}>
          Save
        </Button>
        <Button size="xs" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
