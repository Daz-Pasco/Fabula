import type { WorkSummary } from "@fabula/contracts/catalog";
import { cn } from "@fabula/ui/utils/cn";
import { badgeVariants } from "@fabula/ui/variants/badge";
import { Link } from "@tanstack/react-router";

const LONG_TITLE = 60;

export function WorkHeading({
  work: { title, authors, genres, pages },
}: {
  work: WorkSummary;
}) {
  return (
    <header className="flex min-w-0 flex-col gap-6 max-md:items-center max-md:text-center">
      <div className="flex min-w-0 flex-col gap-3">
        <h1
          className={cn(
            "text-balance wrap-anywhere",
            title.length > LONG_TITLE ? "text-metric" : "text-display",
          )}
        >
          {title}
        </h1>
        <p className="text-lg text-foreground/75">{authors.join(", ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 max-md:justify-center">
        <p className="mr-2 text-sm text-foreground/75 tabular-nums">
          {pages} pages
        </p>
        {genres.map((genre) => (
          <Link
            key={genre}
            to="/explore"
            search={{ genre }}
            className={cn(
              badgeVariants({ variant: "muted", shape: "pill" }),
              "h-7 px-3 text-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-focus",
            )}
          >
            {genre}
          </Link>
        ))}
      </div>
    </header>
  );
}
