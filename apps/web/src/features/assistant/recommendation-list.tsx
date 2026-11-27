import type { RunRecommendation } from "@fabula/contracts/assistant";
import { Badge } from "@fabula/ui/primitives/badge";
import { Card, CardContent } from "@fabula/ui/primitives/card";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { BookCover } from "../../shared/books/book-cover";
import { MethodInfo } from "../recommendations/method-info";
import {
  selectedBooks,
  selectionMethod,
  selectionNotice,
  selectionTitle,
} from "../recommendations/selection-text";

function describeFilter({
  query,
  genre,
  maxPages,
}: RunRecommendation["filter"]) {
  return [query && `“${query}”`, genre, maxPages && `Up to ${maxPages} pages`]
    .filter(Boolean)
    .join(" · ");
}

export function RecommendationList({
  recommendation: { filter, selection },
  onOpenBook,
}: {
  recommendation: RunRecommendation;
  onOpenBook: () => void;
}) {
  const titleId = useId();
  const books = selectedBooks(selection);
  const method = selectionMethod(selection);
  const notice = selectionNotice(selection);
  const filters = describeFilter(filter);

  return (
    <Card size="sm" className="mb-3 animate-fade-up">
      <CardContent className="grid gap-2 text-xs">
        <div className="grid gap-0.5">
          <div className="flex items-center gap-1">
            <h4 id={titleId} className="text-sm font-medium text-foreground">
              {selectionTitle(selection)}
            </h4>
            {method ? <MethodInfo>{method}</MethodInfo> : null}
          </div>
          {filters ? (
            <p className="wrap-anywhere text-muted-foreground">{filters}</p>
          ) : null}
          {notice ? <p className="text-muted-foreground">{notice}</p> : null}
        </div>
        {books.length ? (
          <ol aria-labelledby={titleId} className="divide-y">
            {books.map(({ work, why }) => (
              <li
                key={work.id}
                className="flex min-w-0 gap-3 py-2 first:pt-0 last:pb-0"
              >
                <span aria-hidden="true" className="w-10 shrink-0">
                  <BookCover work={work} copy size="small" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <Link
                    to="/works/$workId"
                    params={{ workId: work.id }}
                    onClick={onOpenBook}
                    aria-label={`${work.title} by ${work.authors.join(", ")}`}
                    className="line-clamp-2 rounded-sm text-sm font-medium text-foreground transition-colors outline-none hover:text-link focus-visible:ring-3 focus-visible:ring-focus"
                  >
                    {work.title}
                  </Link>
                  <p className="line-clamp-1 text-muted-foreground">
                    {work.authors.join(", ")}
                  </p>
                  {why.length ? (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {why.map((reason) => (
                        <Badge key={reason} variant="muted" shape="pill">
                          {reason}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </CardContent>
    </Card>
  );
}
