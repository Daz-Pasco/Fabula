import type { WorkSummary } from "@fabula/contracts/catalog";
import { cn } from "@fabula/ui/utils/cn";
import { type HistoryState, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BookCover } from "./book-cover";

const FIRST_CARDS = 6;

export function BookCard({
  work,
  index,
  flies = false,
  copy = false,
  caption,
  action,
  state,
}: {
  work: WorkSummary;
  index: number;
  flies?: boolean;
  copy?: boolean;
  caption?: ReactNode;
  action?: ReactNode;
  state?: HistoryState;
}) {
  return (
    <article
      className="view-item relative flex min-w-0 animate-fade-up flex-col gap-2"
      style={{
        animationDelay: `${index * 30}ms`,
        viewTransitionName: copy ? undefined : `book-${work.id}`,
      }}
    >
      <Link
        to="/works/$workId"
        params={{ workId: work.id }}
        state={state}
        className="group/book flex flex-col gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-focus"
      >
        <BookCover
          work={work}
          flies={flies}
          copy={copy}
          priority={index < FIRST_CARDS}
        />
        <div className={cn("flex flex-col gap-0.5", action ? "pr-8" : "")}>
          <h3
            title={work.title}
            className="line-clamp-2 text-sm font-medium text-foreground transition-colors group-hover/book:text-link"
          >
            {work.title}
          </h3>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {work.authors.join(", ")}
          </p>
        </div>
      </Link>
      {action ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-2/3">
          <div className="pointer-events-auto absolute top-full -right-1.5 mt-1.5">
            {action}
          </div>
        </div>
      ) : null}
      {caption ? (
        <div className="text-xs text-muted-foreground">{caption}</div>
      ) : null}
    </article>
  );
}
