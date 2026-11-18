import type { OwnReview } from "@fabula/contracts/community";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@fabula/ui/primitives/collapsible";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useState } from "react";

export function ReviewBody({
  review: { body, hasSpoilers },
}: {
  review: Pick<OwnReview, "body" | "hasSpoilers">;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const text = (
    <p className="max-w-prose text-sm whitespace-pre-line wrap-anywhere">
      {body}
    </p>
  );

  if (!hasSpoilers) return text;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        This review contains spoilers.
        <CollapsibleTrigger
          className={buttonVariants({ variant: "outline", size: "xs" })}
        >
          {isOpen ? "Hide" : "Show"}
        </CollapsibleTrigger>
      </div>
      <CollapsiblePanel>
        <div className="pt-2">{text}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}
