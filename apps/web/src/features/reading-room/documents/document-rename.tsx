import { documentTitle, type PersonalDocument } from "@fabula/contracts/reader";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { DialogClose, DialogFooter } from "@fabula/ui/primitives/dialog";
import { Field, FieldLabel } from "@fabula/ui/primitives/field";
import { Input } from "@fabula/ui/primitives/input";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useState } from "react";
import { useApp } from "../../../app/context";
import { useOperation } from "../../../shared/use-operation";

export function DocumentRename({
  document,
  onRenamed,
}: {
  document: PersonalDocument;
  onRenamed: () => void;
}) {
  const { orpc } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  const written = draft ?? document.title;
  const title = documentTitle.safeParse(written);
  const { run, isPending, isFailed, isMissing } = useOperation({
    send: (change: { documentId: string; title: string }, operationId) =>
      orpc.reader.documents.rename.call({ ...change, operationId }),
    affects: orpc.reader.key(),
    mutationKey: orpc.reader.documents.rename.key(),
  });

  function rename() {
    if (!title.success) return;

    run({ documentId: document.id, title: title.data }, { onSaved: onRenamed });
  }

  return (
    <form className="grid gap-4" action={rename}>
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input value={written} onValueChange={setDraft} disabled={isPending} />
      </Field>
      {isFailed ? (
        <p role="alert" className="text-sm text-destructive">
          {isMissing
            ? "This document was deleted."
            : "Could not rename the document. Try again."}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose
          className={buttonVariants({ variant: "outline" })}
          disabled={isPending}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          disabled={isPending || !title.success}
          focusableWhenDisabled
        >
          <Swap
            state={isPending ? "pending" : "ready"}
            options={{ ready: "Rename", pending: "Renaming…" }}
          />
        </Button>
      </DialogFooter>
    </form>
  );
}
