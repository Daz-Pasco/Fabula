import type { LibraryEntry } from "@fabula/contracts/library";
import { Button } from "@fabula/ui/primitives/button";
import { Rating } from "@fabula/ui/primitives/rating";
import { useRef } from "react";

export function RatingChoice({
  value,
  disabled,
  onChange,
}: {
  value: LibraryEntry["rating"];
  disabled: boolean;
  onChange: (rating: LibraryEntry["rating"]) => void;
}) {
  const stars = useRef<HTMLDivElement>(null);

  function clear() {
    onChange(null);
    stars.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
  }

  return (
    <div className="flex min-h-8 items-center gap-3">
      <Rating
        ref={stars}
        value={value}
        disabled={disabled}
        deselectable
        onValueChange={onChange}
      />
      {value === null ? (
        <span className="text-sm text-muted-foreground">Not rated</span>
      ) : (
        <Button
          variant="muted"
          size="sm"
          className="-ml-1"
          disabled={disabled}
          onClick={clear}
        >
          Clear
        </Button>
      )}
    </div>
  );
}
