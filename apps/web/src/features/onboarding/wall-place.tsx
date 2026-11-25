import type { WorkSummary } from "@fabula/contracts/catalog";
import { cn } from "@fabula/ui/utils/cn";
import { useState } from "react";
import { BookCover } from "../../shared/books/book-cover";

export function WallPlace({
  work,
  isChosen,
  turn,
}: {
  work: WorkSummary;
  isChosen: boolean;
  turn: number;
}) {
  const [shown, setShown] = useState({ work, isChosen });
  const [covered, setCovered] = useState<typeof shown | null>(null);

  if (shown.work.id !== work.id) {
    setCovered(shown);
    setShown({ work, isChosen });
  } else if (shown.isChosen !== isChosen) {
    setShown({ work, isChosen });
  }

  return [covered, shown].map((cover) =>
    cover ? (
      <div
        key={cover.work.id}
        className="absolute inset-0 animate-turn-in rounded-md bg-background"
        style={{ animationDelay: `${turn * 28}ms` }}
      >
        <BookCover
          work={cover.work}
          copy={cover === covered}
          className={cn(
            "transition-[filter,opacity] duration-500",
            cover.isChosen ? "" : "opacity-35 grayscale",
          )}
        />
      </div>
    ) : null,
  );
}
