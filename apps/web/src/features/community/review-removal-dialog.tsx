import type { OwnReview, ReviewRemoval } from "@fabula/contracts/community";
import { useRef } from "react";
import { useApp } from "../../app/context";
import { RemovalDialog, RemovalForm } from "../../shared/removal-dialog";
import { hasCode } from "../../shared/rpc-error";
import { useOperation } from "../../shared/use-operation";
import type {
  ReviewDialogController,
  ReviewedBook,
} from "./review-dialog-controllers";

export function ReviewRemovalDialog({
  controller,
}: {
  controller: ReviewDialogController;
}) {
  const { orpc } = useApp();

  return (
    <RemovalDialog<ReviewedBook>
      controller={controller}
      mutationKey={orpc.community.reviews.remove.key()}
      title="Delete your review?"
      describe={({ title }) =>
        `Your review of “${title}” and its votes will be deleted. The book stays in your library.`
      }
    >
      {({ workId, review }) =>
        review ? (
          <ReviewRemovalForm
            key={review.id}
            workId={workId}
            review={review}
            onRemoved={() => controller.close()}
          />
        ) : null
      }
    </RemovalDialog>
  );
}

function ReviewRemovalForm({
  workId,
  review,
  onRemoved,
}: {
  workId: string;
  review: OwnReview;
  onRemoved: () => void;
}) {
  const { orpc } = useApp();
  const base = useRef(review);
  const { run, conflict, isPending, isFailed } = useOperation({
    send: async (change: ReviewRemoval, operationId) => {
      try {
        await orpc.community.reviews.remove.call({ ...change, operationId });
      } catch (error) {
        if (!hasCode(error, "NOT_FOUND")) throw error;
      }
    },
    reload: () => orpc.community.reviews.mine.call({ workId }),
    affects: orpc.community.reviews.key(),
    mutationKey: orpc.community.reviews.remove.key(),
  });

  return (
    <RemovalForm
      action="delete"
      conflict={
        conflict && "This review has changed. Confirm again to delete it."
      }
      failure={isFailed ? "Could not delete the review. Try again." : null}
      isPending={isPending}
      onConfirm={() => {
        const { id, revision } = conflict ?? base.current;

        if (conflict) base.current = conflict;
        run({ id, expectedRevision: revision }, { onSaved: onRemoved });
      }}
    />
  );
}
