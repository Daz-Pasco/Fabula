import type { RecentBook as Book } from "@fabula/contracts/reader/reading";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { BookCover } from "../../shared/books/book-cover";
import { progressText, ReadingProgress } from "./reading-progress";

export function RecentBook({
  book: { textId, work, progress, sectionTitle },
  isFirst,
}: {
  book: Book;
  isFirst: boolean;
}) {
  const read = progressText(progress);
  const { title } = work;

  return (
    <li className="flex min-w-0 items-center gap-4 px-4 py-3">
      <BookCover
        work={work}
        size="small"
        priority={isFirst}
        className="w-12 shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          to="/works/$workId"
          params={{ workId: work.id }}
          className="w-fit max-w-full truncate rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-focus"
        >
          {title}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {work.authors.join(", ")}
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5">
          <ReadingProgress progress={progress} className="w-16 sm:w-24" />
          <p className="grow basis-16 truncate text-xs text-muted-foreground tabular-nums">
            {sectionTitle ? `${read} read · ${sectionTitle}` : `${read} read`}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Link
          to="/works/$workId"
          params={{ workId: work.id }}
          aria-label={`Details of ${title}`}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "max-sm:hidden",
          })}
        >
          Details
        </Link>
        <Link
          to="/read/$textId"
          params={{ textId }}
          aria-label={`Continue ${title}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <BookOpen aria-hidden="true" />
          Continue
        </Link>
      </div>
    </li>
  );
}
