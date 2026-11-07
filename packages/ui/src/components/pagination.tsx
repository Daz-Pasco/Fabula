import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../primitives/button";
import { cn } from "../utils/cn";
import { RollingNumber } from "./rolling-number";

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  className,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  className?: string;
  onChange: (page: number) => void;
}) {
  const safeTotalPages = Math.max(1, totalPages);
  const first = Math.min((page - 1) * pageSize + 1, total);
  const last = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4",
        className,
      )}
    >
      <p
        aria-live="polite"
        aria-atomic="true"
        className="text-xs text-muted-foreground"
      >
        {total === 0 ? (
          "No results"
        ) : (
          <>
            <RollingNumber value={first} />–<RollingNumber value={last} /> of{" "}
            <RollingNumber value={total} />
          </>
        )}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Previous page"
          disabled={page <= 1}
          focusableWhenDisabled
          className="data-disabled:pointer-events-none"
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft
            aria-hidden="true"
            className="transition-transform duration-200 ease-spring group-hover/button:-translate-x-0.5"
          />
        </Button>
        <span className="px-2 text-xs text-muted-foreground tabular-nums">
          Page <RollingNumber value={page} /> of{" "}
          <RollingNumber value={safeTotalPages} />
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next page"
          disabled={page >= safeTotalPages}
          focusableWhenDisabled
          className="data-disabled:pointer-events-none"
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight
            aria-hidden="true"
            className="transition-transform duration-200 ease-spring group-hover/button:translate-x-0.5"
          />
        </Button>
      </div>
    </nav>
  );
}
