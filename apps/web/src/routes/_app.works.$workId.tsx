import { buttonVariants } from "@fabula/ui/variants/button";
import { noop, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useHydrated,
  useLocation,
} from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { useState } from "react";
import { useApp } from "../app/context";
import { pageTitle } from "../app/page-title";
import { Missing } from "../app/route-states";
import { CoverGlow } from "../features/catalog/cover-glow";
import { DownloadLink } from "../features/catalog/download-link";
import { EditionDetails } from "../features/catalog/edition-details";
import { WorkHeading } from "../features/catalog/work-heading";
import { BookReviews } from "../features/community/book-reviews";
import {
  bookReviewsQuery,
  firstReviews,
  ownReviewQuery,
} from "../features/community/community-queries";
import { AddBookButton } from "../features/library/add-book-button";
import { membershipQuery } from "../features/library/membership-query";
import { ReaderCheckFailed } from "../features/reader/reader-check-failed";
import { readableQuery } from "../features/reader/reader-queries";
import { BookCover } from "../shared/books/book-cover";
import { hasCode } from "../shared/rpc-error";

export const Route = createFileRoute("/_app/works/$workId")({
  loader: async ({ context: { orpc, queryClient }, params }) => {
    try {
      const [{ work, editions }] = await Promise.all([
        queryClient.query(
          orpc.catalog.detail.queryOptions({
            input: { id: params.workId },
            staleTime: "static",
          }),
        ),
        queryClient.query(membershipQuery(orpc, [params.workId])),
      ]);

      void queryClient.query(readableQuery(orpc, editions)).catch(noop);
      void Promise.all([
        queryClient.query(bookReviewsQuery(orpc, params.workId, firstReviews)),
        queryClient.query(ownReviewQuery(orpc, params.workId)),
      ]).catch(noop);

      return { title: work.title };
    } catch (error) {
      if (hasCode(error, "NOT_FOUND")) throw notFound();

      throw error;
    }
  },
  head: ({ loaderData }) => (loaderData ? pageTitle(loaderData.title) : {}),
  component: WorkPage,
  notFoundComponent: Missing,
});

function WorkPage() {
  const { workId } = Route.useParams();
  const { orpc } = useApp();
  const {
    data: { work, editions },
  } = useSuspenseQuery(
    orpc.catalog.detail.queryOptions({ input: { id: workId } }),
  );
  const { data: saved } = useSuspenseQuery(membershipQuery(orpc, [workId]));
  const check = useQuery(readableQuery(orpc, editions));
  const isHydrated = useHydrated();
  const available = isHydrated ? check : undefined;
  const explored = useLocation({ select: ({ state }) => state.explore });
  const texts = new Map(
    available?.data?.map(({ editionId, textId }) => [editionId, textId]),
  );
  const [chosenId, setChosenId] = useState<string | null>(null);
  const edition =
    editions.find(({ id }) => id === chosenId) ??
    editions.find(({ id }) => texts.has(id)) ??
    editions[0];
  const textId = edition && texts.get(edition.id);
  const shown = edition
    ? { ...work, coverUrl: edition.coverUrl, pages: edition.pages }
    : work;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <Link
        to="/explore"
        search={isHydrated ? explored : undefined}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className:
            "-ml-2 self-start [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-spring hover:[&_svg]:-translate-x-0.5",
        })}
      >
        <ArrowLeft aria-hidden="true" data-icon="inline-start" />
        Back to Explore
      </Link>
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center justify-items-center gap-x-12 gap-y-8 md:my-auto md:grid-cols-[15rem_minmax(0,1fr)] md:justify-items-start lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-16">
        <div className="group/book relative isolate w-44 md:w-full">
          <CoverGlow coverUrl={shown.coverUrl} />
          <BookCover
            work={shown}
            flies
            priority
            className="rounded-lg shadow-2xl"
          />
        </div>
        <div className="relative flex min-w-0 flex-col gap-8 max-md:items-center">
          <WorkHeading work={shown} />
          <div className="flex flex-wrap items-start gap-3 max-md:justify-center">
            {textId ? (
              <Link
                to="/read/$textId"
                params={{ textId }}
                className={buttonVariants({ size: "xl" })}
              >
                <BookOpen aria-hidden="true" />
                Open in the reader
              </Link>
            ) : null}
            <AddBookButton
              key={workId}
              workId={workId}
              isSaved={saved.includes(workId)}
              variant={textId ? "outline" : "default"}
              size="xl"
            />
          </div>
          {available?.isError ? (
            <ReaderCheckFailed
              isRetrying={available.isFetching}
              onRetry={() => void available.refetch()}
            />
          ) : null}
          {available?.isSuccess && !textId ? (
            <p role="status" className="text-sm text-foreground/75">
              This edition is not available in the reader.
            </p>
          ) : null}
        </div>
        <div className="relative justify-self-center md:-mt-3">
          {edition?.epub ? (
            <DownloadLink
              key={edition.id}
              epub={edition.epub}
              filename={`${edition.title}.epub`}
            />
          ) : (
            <p className="text-sm text-foreground/75">EPUB unavailable</p>
          )}
        </div>
      </div>
      {edition ? (
        <div className="relative mx-auto w-full max-w-5xl border-t pt-6">
          <EditionDetails
            edition={edition}
            editions={editions}
            onChoose={setChosenId}
          />
        </div>
      ) : null}
      <div className="relative mx-auto w-full max-w-5xl border-t pt-6">
        <BookReviews key={workId} work={work} />
      </div>
    </div>
  );
}
