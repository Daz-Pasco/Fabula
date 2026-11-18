import type { OtherReview } from "@fabula/contracts/community";
import { ToggleGroupItem } from "@fabula/ui/primitives/toggle-group";
import { ThumbsUp } from "lucide-react";
import { useVote } from "./use-vote";

export function UsefulButton({ review }: { review: OtherReview }) {
  const { run, isPending, isFailed } = useVote(review);
  const { useful, isUsefulToMe } = review;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroupItem
        className="h-7 px-2.5"
        pressed={isUsefulToMe}
        disabled={isPending}
        focusableWhenDisabled
        onPressedChange={(isUseful) => run({ isUseful })}
      >
        <ThumbsUp aria-hidden="true" />
        Useful
        {useful ? (
          <span className="tabular-nums">
            {useful}
            <span className="sr-only">{useful === 1 ? " vote" : " votes"}</span>
          </span>
        ) : null}
      </ToggleGroupItem>
      {isFailed ? (
        <p role="alert" className="text-xs text-destructive">
          Could not save your vote. Try again.
        </p>
      ) : null}
    </div>
  );
}
