import type { OtherReview } from "@fabula/contracts/community";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import type { ReactNode } from "react";
import { ReportDialog } from "./report-dialog";
import { ReviewBody } from "./review-body";
import { ReviewFacts } from "./review-facts";
import { UsefulButton } from "./useful-button";

export function ReviewCard({
  review,
  picture,
  heading,
  isOwn = false,
}: {
  review: OtherReview;
  picture: ReactNode;
  heading: ReactNode;
  isOwn?: boolean;
}) {
  return (
    <article className={surfaceVariants({ className: "flex gap-3 sm:gap-4" })}>
      {picture}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <header className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            {heading}
            <ReviewFacts review={review} />
          </div>
          {isOwn ? null : <ReportDialog review={review} />}
        </header>
        <ReviewBody review={review} />
        {isOwn ? null : <UsefulButton review={review} />}
      </div>
    </article>
  );
}
