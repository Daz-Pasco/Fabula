import type { LibraryEntry } from "@fabula/contracts/library";
import { Star } from "lucide-react";

export function RatingMark({ rating }: Pick<LibraryEntry, "rating">) {
  return rating ? (
    <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
      <Star aria-hidden="true" className="size-3 fill-current" />
      <span aria-hidden="true">{rating}</span>
      <span className="sr-only">, rated {rating} out of 5</span>
    </span>
  ) : null;
}
