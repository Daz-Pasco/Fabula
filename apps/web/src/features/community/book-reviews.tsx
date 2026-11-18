import type { WorkSummary } from "@fabula/contracts/catalog";
import { DialogTrigger } from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { PenLine } from "lucide-react";
import { useState } from "react";
import { useApp } from "../../app/context";
import { PageSection } from "../../shared/page-section";
import {
  bookReviewsQuery,
  firstReviews,
  ownReviewQuery,
} from "./community-queries";
import { OwnReviewCard } from "./own-review";
import { ReviewControls } from "./review-controls";
import { ReviewDialog } from "./review-dialog";
import { createReviewDialogControllers } from "./review-dialog-controllers";
import { ReviewList, ReviewsLoading } from "./review-list";
import { ReviewRemovalDialog } from "./review-removal-dialog";

const section = { id: "reviews-title", title: "Reviews" };

export function BookReviews({ work }: { work: WorkSummary }) {
  return useHydrated() ? (
    <Reviews work={work} />
  ) : (
    <PageSection {...section}>
      <ReviewsLoading />
    </PageSection>
  );
}

function Reviews({ work }: { work: WorkSummary }) {
  const { orpc } = useApp();
  const [dialogs] = useState(createReviewDialogControllers);
  const [selection, setSelection] = useState(firstReviews);
  const { data: own } = useQuery(ownReviewQuery(orpc, work.id));
  const { data } = useQuery(bookReviewsQuery(orpc, work.id, selection));
  const book = { workId: work.id, title: work.title };

  return (
    <PageSection
      {...section}
      description={data ? summarize(data) : undefined}
      action={
        own === null ? (
          <DialogTrigger
            controller={dialogs.write}
            payload={{ ...book, review: null }}
            className={buttonVariants({ variant: "outline" })}
          >
            <PenLine aria-hidden="true" />
            Write a review
          </DialogTrigger>
        ) : null
      }
    >
      {own ? (
        <OwnReviewCard review={own} book={book} dialogs={dialogs} />
      ) : null}
      {data?.total || selection.audience === "friends" ? (
        <ReviewControls
          value={selection}
          onChange={(patch) =>
            setSelection({ ...selection, page: 1, ...patch })
          }
        />
      ) : null}
      <ReviewList
        workId={work.id}
        selection={selection}
        hasOwnReview={Boolean(own)}
        onPageChange={(page) => setSelection({ ...selection, page })}
      />
      <ReviewDialog controller={dialogs.write} />
      <ReviewRemovalDialog controller={dialogs.remove} />
    </PageSection>
  );
}

function summarize({
  average,
  count,
}: {
  average: number | null;
  count: number;
}) {
  if (average === null) return undefined;

  return `${average.toFixed(1)} out of 5, from ${count} ${count === 1 ? "review" : "reviews"}`;
}
