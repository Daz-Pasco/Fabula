import type { OwnReview } from "@fabula/contracts/community";
import { ReadingStateBadge } from "../library/reading-state-badge";
import { UpdatedDate } from "../library/updated-date";
import { Stars } from "./stars";

export function ReviewFacts({
  review: { rating, state, createdAt, isEdited },
}: {
  review: Pick<OwnReview, "rating" | "state" | "createdAt" | "isEdited">;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
      <Stars rating={rating} />
      <ReadingStateBadge state={state} />
      <span>
        <UpdatedDate value={createdAt} />
        {isEdited ? " · edited" : null}
      </span>
    </div>
  );
}
