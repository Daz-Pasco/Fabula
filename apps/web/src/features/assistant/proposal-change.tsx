import type { ProposalSummary } from "@fabula/contracts/assistant";
import { Badge } from "@fabula/ui/primitives/badge";
import { cn } from "@fabula/ui/utils/cn";
import { useState } from "react";
import { readingStateLabels } from "../library/reading-state";

type PreferencesChange = Extract<ProposalSummary, { kind: "preferences" }>;
type LibraryChange = Exclude<ProposalSummary, PreferencesChange>;

function WorkHeading({
  title,
  authors,
}: Pick<LibraryChange, "title" | "authors">) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="min-w-0">
      <button
        type="button"
        title={title}
        aria-expanded={isExpanded}
        className={cn(
          "block w-full rounded-sm text-left text-sm font-medium text-foreground outline-none focus-visible:ring-3 focus-visible:ring-focus",
          isExpanded ? "wrap-anywhere whitespace-normal" : "truncate",
        )}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {title}
      </button>
      {authors.length ? (
        <p className="wrap-anywhere text-muted-foreground">
          {authors.join(", ")}
        </p>
      ) : null}
    </div>
  );
}

export function PreferencesChangeDetails({
  change: { genres, favorites },
}: {
  change: PreferencesChange;
}) {
  return (
    <>
      <strong className="text-sm font-medium text-foreground">
        Update reading interests
      </strong>
      {genres ? (
        <div className="flex flex-wrap gap-1.5">
          {genres.length ? (
            genres.map((genre) => (
              <Badge key={genre} variant="muted">
                {genre}
              </Badge>
            ))
          ) : (
            <span className="text-muted-foreground">Clear genres</span>
          )}
        </div>
      ) : null}
      {favorites ? (
        <div className="grid gap-1">
          <p className="text-muted-foreground">
            {favorites.length
              ? `Favorite books (${favorites.length})`
              : "Clear favorite books"}
          </p>
          {favorites.length ? (
            <ol className="list-decimal space-y-0.5 pl-4 text-foreground">
              {favorites.map(({ id, title, authors }) => (
                <li key={id}>
                  <WorkHeading title={title} authors={authors} />
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

const libraryTitles = {
  add: "Add to library",
  update: "Update library entry",
  remove: "Remove from library",
} satisfies Record<LibraryChange["kind"], string>;

function describeRating({ kind, rating }: LibraryChange) {
  if (rating) return `${rating} / 5`;

  return kind === "update" ? "Clear rating" : "Not rated";
}

export function LibraryChangeDetails({ change }: { change: LibraryChange }) {
  const { kind, title, authors, state, rating } = change;

  return (
    <>
      <strong className="text-sm font-medium text-foreground">
        {libraryTitles[kind]}
      </strong>
      <WorkHeading title={title} authors={authors} />
      {state || rating !== undefined ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {state ? (
            <Badge variant="muted">{readingStateLabels[state]}</Badge>
          ) : null}
          {rating !== undefined ? (
            <Badge variant="muted" className="tabular-nums">
              {describeRating(change)}
            </Badge>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
