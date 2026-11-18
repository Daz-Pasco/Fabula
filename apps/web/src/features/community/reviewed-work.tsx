import type { WorkSummary } from "@fabula/contracts/catalog";
import { Link } from "@tanstack/react-router";

export function ReviewedWork({ work }: { work: WorkSummary }) {
  return (
    <div className="min-w-0">
      <h3 className="text-label">
        <Link
          to="/works/$workId"
          params={{ workId: work.id }}
          className="line-clamp-2 rounded-sm outline-none transition-colors hover:text-link focus-visible:ring-3 focus-visible:ring-focus"
        >
          {work.title}
        </Link>
      </h3>
      <p className="line-clamp-1 text-xs text-muted-foreground">
        {work.authors.join(", ")}
      </p>
    </div>
  );
}
