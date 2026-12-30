import type { LibraryEntry, LibraryUpdate } from "@fabula/contracts/library";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { DialogTrigger } from "@fabula/ui/primitives/dialog";
import { Field, FieldGroup, FieldLabel } from "@fabula/ui/primitives/field";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useForm } from "@tanstack/react-form";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useApp } from "../../app/context";
import { useOperation } from "../../shared/use-operation";
import { EntryConflictCard } from "./entry-conflict-card";
import { createEntryDialogController } from "./entry-dialog-controllers";
import { MissingEntry } from "./missing-entry";
import { RatingChoice } from "./rating-choice";
import { EntryRemovalDialog } from "./removal-dialog";
import { StateChoice } from "./state-choice";

const editableValues = ({ state, rating }: LibraryEntry) => ({ state, rating });

export function EntryForm({
  entry,
  onDone,
}: {
  entry: LibraryEntry;
  onDone: () => void;
}) {
  const { orpc } = useApp();
  const [removal] = useState(createEntryDialogController);
  const [base, setBase] = useState(entry);
  const update = useOperation({
    send: (change: LibraryUpdate, operationId) =>
      orpc.library.update.call({ ...change, operationId }),
    reload: () => orpc.library.detail.call({ id: entry.id }),
    affects: orpc.library.key(),
    derived: orpc.recommendations.key(),
    mutationKey: orpc.library.update.key(),
  });
  const form = useForm({
    defaultValues: editableValues(base),
    onSubmit: ({ value }) => save(value, base),
  });

  function save(
    values: ReturnType<typeof editableValues>,
    { id, revision }: LibraryEntry,
  ) {
    update.run(
      { id, expectedRevision: revision, ...values },
      { onSaved: onDone },
    );
  }

  if (update.isMissing) return <MissingEntry />;

  const { conflict } = update;
  const isDisabled = update.isPending || conflict !== null;

  return (
    <>
      <form className="grid gap-6" action={() => form.handleSubmit()}>
        <FieldGroup>
          <form.Field name="state">
            {(field) => (
              <Field>
                <FieldLabel>Status</FieldLabel>
                <StateChoice
                  value={field.state.value}
                  disabled={isDisabled}
                  onChange={field.handleChange}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="rating">
            {(field) => (
              <Field>
                <FieldLabel>Your rating</FieldLabel>
                <RatingChoice
                  value={field.state.value}
                  disabled={isDisabled}
                  onChange={field.handleChange}
                />
              </Field>
            )}
          </form.Field>
        </FieldGroup>
        {conflict ? (
          <EntryConflictCard
            draft={form.state.values}
            other={conflict}
            onKeepDraft={() => {
              setBase(conflict);
              save(form.state.values, conflict);
            }}
            onUseOther={() => {
              setBase(conflict);
              form.reset(editableValues(conflict));
              update.dismiss();
            }}
          />
        ) : null}
        {update.isFailed ? (
          <p role="alert" className="text-sm text-destructive">
            Could not save your changes. Try again.
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <DialogTrigger
            controller={removal}
            payload={base}
            disabled={update.isPending}
            className={buttonVariants({
              variant: "muted",
              className: "-ml-2.5",
            })}
          >
            <Trash2 aria-hidden="true" />
            Remove
          </DialogTrigger>
          <Button
            type="submit"
            className="min-w-24"
            disabled={isDisabled}
            focusableWhenDisabled
          >
            <Swap
              state={update.isPending ? "pending" : "ready"}
              options={{ ready: "Save", pending: "Saving…" }}
            />
          </Button>
        </div>
      </form>
      <EntryRemovalDialog controller={removal} onRemoved={onDone} />
    </>
  );
}
