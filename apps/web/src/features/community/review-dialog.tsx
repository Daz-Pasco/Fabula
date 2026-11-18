import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@fabula/ui/primitives/dialog";
import { useState } from "react";
import { useApp } from "../../app/context";
import { DiscardDialog } from "../../shared/discard-dialog";
import { useStayWhileSending } from "../../shared/use-stay-while-sending";
import type {
  ReviewDialogController,
  ReviewedBook,
} from "./review-dialog-controllers";
import { ReviewForm } from "./review-form";

export function ReviewDialog({
  controller,
}: {
  controller: ReviewDialogController;
}) {
  const { orpc, queryClient } = useApp();
  const mutationKey = orpc.community.reviews.save.key();
  const stayWhileSending = useStayWhileSending(mutationKey);
  const [hasEdits, setHasEdits] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  return (
    <Dialog
      controller={controller}
      dismissible={!hasEdits}
      onDismissAttempt={() => {
        if (!queryClient.isMutating({ mutationKey })) setIsAsking(true);
      }}
      onOpenChange={(open, details) => {
        if (open) setHasEdits(false);
        stayWhileSending(open, details);
      }}
    >
      <DialogContent<ReviewedBook> className="sm:max-w-lg">
        {({ payload: book }) => (
          <>
            <DialogHeader>
              <DialogTitle>
                {book?.review ? "Edit your review" : "Write a review"}
              </DialogTitle>
              <DialogDescription>{book?.title}</DialogDescription>
            </DialogHeader>
            {book ? (
              <ReviewForm
                key={`${book.workId} ${book.review?.revision}`}
                book={book}
                onEdit={setHasEdits}
                onSaved={() => controller.close()}
              />
            ) : null}
            <DiscardDialog
              isOpen={isAsking}
              description="Your review has not been published."
              onKeep={() => setIsAsking(false)}
              onDiscard={() => {
                setIsAsking(false);
                controller.close();
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
