import { cn } from "@fabula/ui/utils/cn";
import type { ReactNode } from "react";

export function EditionFact({
  term,
  className,
  children,
}: {
  term: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs text-foreground/75">{term}</dt>
      <dd className="mt-1 text-sm wrap-anywhere">{children}</dd>
    </div>
  );
}
