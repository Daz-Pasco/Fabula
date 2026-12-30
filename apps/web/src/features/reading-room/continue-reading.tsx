import type { RecentBook } from "@fabula/contracts/reader/reading";
import { cn } from "@fabula/ui/utils/cn";
import { buttonVariants } from "@fabula/ui/variants/button";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { useApp } from "../../app/context";
import { BookCover } from "../../shared/books/book-cover";
import { LoadFailure } from "../../shared/load-failure";
import { PageSection } from "../../shared/page-section";
import { CoverGlow } from "../catalog/cover-glow";
import { progressText, ReadingProgress } from "./reading-progress";
import { recentBooksQuery } from "./recent-books-query";

export function ContinueReading() {
  const { orpc } = useApp();
  const { data, errorUpdateCount, isFetching, refetch } = useQuery(
    recentBooksQuery(orpc),
  );

  if (!data) {
    return errorUpdateCount ? (
      <PageSection id="continue-title" title="Continue reading">
        <LoadFailure
          message="Could not load your recent books."
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      </PageSection>
    ) : null;
  }

  const [latest, ...others] = data.items.slice(0, 3);

  if (!latest) return null;

  return (
    <section
      aria-labelledby="continue-title"
      className={cn(
        "grid min-w-0 gap-4",
        others.length ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]" : "",
      )}
    >
      <LatestBook book={latest} />
      {others.length ? (
        <ul
          className={cn(
            surfaceVariants({ padding: "none" }),
            "flex min-w-0 flex-col divide-y px-4",
          )}
        >
          {others.map((book) => (
            <OpenBook key={book.textId} book={book} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function LatestBook({
  book: { textId, work, progress, sectionTitle },
}: {
  book: RecentBook;
}) {
  const read = `${progressText(progress)} read`;

  return (
    <div
      className={cn(
        surfaceVariants({ padding: "none" }),
        "group/book relative isolate flex min-w-0 gap-4 overflow-hidden p-4 sm:gap-5 sm:p-5",
      )}
    >
      <CoverGlow coverUrl={work.coverUrl} />
      <BookCover
        work={work}
        copy
        priority
        className="w-26 shrink-0 self-start sm:w-32"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 id="continue-title" className="text-xs text-foreground/75">
          Continue reading
        </h2>
        <p title={work.title} className="mt-0.5 line-clamp-2 text-title">
          {work.title}
        </p>
        <p className="mt-0.5 truncate text-sm text-foreground/75">
          {work.authors.join(", ")}
        </p>
        <div className="mt-auto flex min-w-0 flex-col gap-2 pt-4">
          <ReadingProgress progress={progress} className="bg-foreground/12" />
          <p className="truncate text-xs text-foreground/75 tabular-nums">
            {sectionTitle ? `${read} · ${sectionTitle}` : read}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Link
              to="/read/$textId"
              params={{ textId }}
              aria-label={`Continue ${work.title}`}
              className={buttonVariants()}
            >
              <BookOpen aria-hidden="true" />
              Continue
            </Link>
            <Link
              to="/works/$workId"
              params={{ workId: work.id }}
              aria-label={`Details of ${work.title}`}
              className={buttonVariants({ variant: "ghost" })}
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function OpenBook({ book: { textId, work, progress } }: { book: RecentBook }) {
  return (
    <li className="flex min-w-0 flex-1">
      <Link
        to="/read/$textId"
        params={{ textId }}
        aria-label={`Continue ${work.title}, ${progressText(progress)} read`}
        className="group/book flex min-w-0 flex-1 items-center gap-3 rounded-md py-3 outline-none focus-visible:ring-3 focus-visible:ring-focus"
      >
        <BookCover
          work={work}
          copy
          size="small"
          className="w-12 shrink-0 rounded-sm"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-sm font-medium transition-colors group-hover/book:text-link">
            {work.title}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {progressText(progress)} read
          </p>
          <ReadingProgress progress={progress} className="mt-1.5" />
        </div>
      </Link>
    </li>
  );
}
