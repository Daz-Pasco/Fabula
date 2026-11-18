import type { OwnReview } from "@fabula/contracts/community";
import { DialogTrigger } from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import { Pencil, Trash2 } from "lucide-react";
import { ReviewBody } from "./review-body";
import type { ReviewDialogControllers } from "./review-dialog-controllers";
import { ReviewFacts } from "./review-facts";

export function OwnReviewCard({
  review,
  book,
  dialogs,
}: {
  review: OwnReview;
  book: { workId: string; title: string };
  dialogs: ReviewDialogControllers;
}) {
  const payload = { ...book, review };

  return (
    <article
      className={surfaceVariants({
        variant: "muted",
        className: "flex flex-col gap-3 sm:p-5",
      })}
    >
      <h3 className="text-label">Your review</h3>
      <ReviewFacts review={review} />
      <ReviewBody review={review} />
      {review.isHidden ? (
        <p className="text-sm text-muted-foreground">
          Hidden from other readers after several reports. Only you can see it.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <DialogTrigger
          controller={dialogs.write}
          payload={payload}
          aria-label="Edit your review"
          className={buttonVariants({ variant: "outline" })}
        >
          <Pencil aria-hidden="true" />
          Edit
        </DialogTrigger>
        <DialogTrigger
          controller={dialogs.remove}
          payload={payload}
          aria-label="Delete your review"
          className={buttonVariants({ variant: "muted" })}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </DialogTrigger>
        {review.useful ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {review.useful === 1
              ? "1 reader found it useful"
              : `${review.useful} readers found it useful`}
          </p>
        ) : null}
      </div>
    </article>
  );
}
