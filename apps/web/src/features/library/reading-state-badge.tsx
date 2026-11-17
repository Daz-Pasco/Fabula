import type { LibraryEntry } from "@fabula/contracts/library";
import { Badge } from "@fabula/ui/primitives/badge";
import { readingStateLabels, readingStateVariants } from "./reading-state";

export function ReadingStateBadge({ state }: Pick<LibraryEntry, "state">) {
  return (
    <Badge variant={readingStateVariants[state]} shape="pill">
      {readingStateLabels[state]}
    </Badge>
  );
}
