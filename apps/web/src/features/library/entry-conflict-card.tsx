import type { LibraryEntry } from "@fabula/contracts/library";
import { Button } from "@fabula/ui/primitives/button";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import { describeEntry } from "./reading-state";

type Values = Pick<LibraryEntry, "state" | "rating">;

export function EntryConflictCard({
  draft,
  other,
  onKeepDraft,
  onUseOther,
}: {
  draft: Values;
  other: Values;
  onKeepDraft: () => void;
  onUseOther: () => void;
}) {
  return (
    <div
      role="alert"
      className={surfaceVariants({
        variant: "outline",
        padding: "sm",
        className: "grid animate-fade-up gap-2 text-xs",
      })}
    >
      <strong className="text-label">
        This entry changed while you were editing
      </strong>
      <p className="text-muted-foreground">
        Saved version: {describeEntry(other)}. Your draft:{" "}
        {describeEntry(draft)}.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="xs" onClick={onKeepDraft}>
          Keep mine
        </Button>
        <Button variant="outline" size="xs" onClick={onUseOther}>
          Use saved version
        </Button>
      </div>
    </div>
  );
}
