import type { PersonalDocument } from "@fabula/contracts/reader";
import { Badge } from "@fabula/ui/primitives/badge";
import { progressText, ReadingProgress } from "../reading-progress";
import { documentStates } from "./document-state";

export function DocumentStatus({ document }: { document: PersonalDocument }) {
  const { title, state, progress, failure } = document;
  const { label, variant } = documentStates[state];

  return (
    <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
      <div aria-live="polite" aria-atomic="true">
        <span className="sr-only">{title}: </span>
        {state === "ready" ? (
          progress === null ? (
            "Not started"
          ) : (
            `${progressText(progress)} read`
          )
        ) : (
          <Badge variant={variant} shape="pill">
            {label}
          </Badge>
        )}
      </div>
      {state === "ready" && progress !== null ? (
        <ReadingProgress progress={progress} />
      ) : null}
      {state === "failed" ? (
        <p>{failure ?? "This file could not be prepared."}</p>
      ) : null}
    </div>
  );
}
