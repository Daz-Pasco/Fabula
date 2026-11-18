import type { Reader } from "@fabula/contracts/community";
import { EmptyState } from "@fabula/ui/components/empty-state";
import { Pagination } from "@fabula/ui/components/pagination";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { BookCover } from "../../shared/books/book-cover";
import { PageSection } from "../../shared/page-section";
import { readerReviewsQuery } from "./community-queries";
import { ReviewCard } from "./review-card";
import { ReviewedWork } from "./reviewed-work";

export function ReaderReviews({
  reader,
  page,
  onPageChange,
}: {
  reader: Reader;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const { orpc } = useApp();
  const { data } = useSuspenseQuery(readerReviewsQuery(orpc, reader.id, page));
  const isOwn = reader.relation === "self";

  return (
    <PageSection id="reader-reviews-title" title="Reviews">
      {data.items.length ? (
        <ul className="flex flex-col gap-3" aria-label="Reviews">
          {data.items.map((review) => (
            <li key={review.id}>
              <ReviewCard
                review={review}
                picture={
                  <BookCover
                    work={review.work}
                    copy
                    size="small"
                    className="w-14 shrink-0 self-start"
                  />
                }
                heading={<ReviewedWork work={review.work} />}
                isOwn={isOwn}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No reviews yet"
          description={
            isOwn
              ? "Open a book you finished and write what you think of it."
              : `${reader.name} has not reviewed any book.`
          }
        />
      )}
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
    </PageSection>
  );
}
