import { Pagination } from "@fabula/ui/components/pagination";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { LoadFailure } from "../../shared/load-failure";
import { ProfileAvatar } from "../../shared/profile-avatar";
import { AuthorName } from "./author-name";
import { bookReviewsQuery, type ReviewSelection } from "./community-queries";
import { ReviewCard } from "./review-card";

export function ReviewList({
  workId,
  selection,
  hasOwnReview,
  onPageChange,
}: {
  workId: string;
  selection: ReviewSelection;
  hasOwnReview: boolean;
  onPageChange: (page: number) => void;
}) {
  const { orpc } = useApp();
  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery(
    bookReviewsQuery(orpc, workId, selection),
  );

  const failure = isError ? (
    <LoadFailure
      message={
        data ? "Could not refresh the reviews." : "Could not load the reviews."
      }
      isRetrying={isFetching}
      onRetry={() => void refetch()}
    />
  ) : null;

  function describeEmpty() {
    if (selection.audience === "friends") {
      return "None of your friends has reviewed this book.";
    }

    return hasOwnReview
      ? "No other reader has reviewed this book."
      : "No reviews yet.";
  }

  if (!data) return failure ?? <ReviewsLoading />;
  if (!data.items.length) {
    return (
      <>
        {failure}
        <p className="text-sm text-muted-foreground">{describeEmpty()}</p>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {failure}
      <ul
        aria-label="Reviews by other readers"
        aria-busy={isPlaceholderData}
        className="flex flex-col gap-3 transition-opacity duration-300 aria-busy:opacity-50 aria-busy:delay-150"
      >
        {data.items.map((review) => (
          <li key={review.id}>
            <ReviewCard
              review={review}
              picture={<ProfileAvatar name={review.author.name} />}
              heading={<AuthorName review={review} />}
            />
          </li>
        ))}
      </ul>
      {data.totalPages > 1 ? (
        <Pagination
          className="mt-0"
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          totalPages={data.totalPages}
          onChange={onPageChange}
        />
      ) : null}
    </div>
  );
}

export function ReviewsLoading() {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Loading the reviews…
    </p>
  );
}
