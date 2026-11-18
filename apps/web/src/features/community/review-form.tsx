import {
  type ReviewDraft,
  reviewBodyLength,
  reviewDraftSchema,
  reviewStates,
} from "@fabula/contracts/community";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { Checkbox } from "@fabula/ui/primitives/checkbox";
import { Chip, ChipGroup } from "@fabula/ui/primitives/chip-group";
import { DialogClose, DialogFooter } from "@fabula/ui/primitives/dialog";
import { Field, FieldGroup, FieldLabel } from "@fabula/ui/primitives/field";
import { Rating } from "@fabula/ui/primitives/rating";
import { Textarea } from "@fabula/ui/primitives/textarea";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useForm } from "@tanstack/react-form";
import { useId, useState } from "react";
import { readingStateLabels } from "../library/reading-state";
import type { ReviewedBook } from "./review-dialog-controllers";
import { useSaveReview } from "./use-save-review";

type Values = Omit<ReviewDraft, "rating"> & { rating: number | null };

const toValues = (review: ReviewedBook["review"]): Values => ({
  rating: review?.rating ?? null,
  state: review?.state ?? "completed",
  body: review?.body ?? "",
  hasSpoilers: review?.hasSpoilers ?? false,
});

function describeMissing({ rating, body }: Values) {
  if (rating === null) {
    return body.trim()
      ? "Add a rating to publish."
      : "Add a rating and some text to publish.";
  }

  return body.trim() ? null : "Add some text to publish.";
}

export function ReviewForm({
  book: { workId, review },
  onEdit,
  onSaved,
}: {
  book: ReviewedBook;
  onEdit: (hasEdits: boolean) => void;
  onSaved: () => void;
}) {
  const missingId = useId();
  const [base, setBase] = useState(review);
  const { run, conflict, isPending, isFailed } = useSaveReview();
  const form = useForm({
    defaultValues: toValues(review),
    listeners: {
      onChange: ({ formApi }) => onEdit(!formApi.state.isDefaultValue),
    },
    onSubmit: ({ value }) => {
      const draft = reviewDraftSchema.safeParse(value);

      if (!draft.success) return;

      const replaced = conflict ? conflict.review : base;

      setBase(replaced);
      run(
        {
          workId,
          expectedRevision: replaced?.revision ?? null,
          ...draft.data,
        },
        { onSaved },
      );
    },
  });

  return (
    <form className="grid gap-5" action={() => form.handleSubmit()}>
      <FieldGroup>
        <form.Field name="rating">
          {(field) => (
            <Field>
              <FieldLabel>Your rating</FieldLabel>
              <Rating
                value={field.state.value}
                disabled={isPending}
                onValueChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="state">
          {(field) => (
            <Field>
              <FieldLabel>How far you read</FieldLabel>
              <ChipGroup
                value={field.state.value}
                disabled={isPending}
                onValueChange={(state) => {
                  if (state !== null) field.handleChange(state);
                }}
              >
                {reviewStates.map((state) => (
                  <Chip key={state} value={state}>
                    {readingStateLabels[state]}
                  </Chip>
                ))}
              </ChipGroup>
            </Field>
          )}
        </form.Field>
        <form.Field name="body">
          {(field) => (
            <Field>
              <FieldLabel>Your review</FieldLabel>
              <Textarea
                className="min-h-36"
                value={field.state.value}
                maxLength={reviewBodyLength}
                disabled={isPending}
                onValueChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="hasSpoilers">
          {(field) => (
            <Field orientation="horizontal">
              <Checkbox
                checked={field.state.value}
                disabled={isPending}
                onCheckedChange={field.handleChange}
              />
              <FieldLabel>Contains spoilers</FieldLabel>
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      <p className="text-xs text-muted-foreground">
        Every reader can see it, with the name of your account. Your library
        gets the same status and rating.
      </p>
      {conflict ? (
        <p role="alert" className="text-sm text-destructive">
          {conflict.review
            ? "This review changed while you were editing. Publish again to replace it."
            : "This review was deleted while you were editing. Publish again to bring it back."}
        </p>
      ) : null}
      {isFailed ? (
        <p role="alert" className="text-sm text-destructive">
          Could not publish your review. Try again.
        </p>
      ) : null}
      <form.Subscribe selector={({ values }) => describeMissing(values)}>
        {(missing) => (
          <>
            {missing ? (
              <p id={missingId} className="text-xs text-muted-foreground">
                {missing}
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
                disabled={isPending || missing !== null}
                focusableWhenDisabled
                aria-describedby={missing ? missingId : undefined}
              >
                <Swap
                  state={isPending ? "pending" : "ready"}
                  options={{ ready: "Publish", pending: "Publishing…" }}
                />
              </Button>
            </DialogFooter>
          </>
        )}
      </form.Subscribe>
    </form>
  );
}
