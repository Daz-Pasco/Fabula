import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export function Shimmer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block animate-shimmer-text bg-[linear-gradient(90deg,var(--color-muted-foreground)_35%,var(--color-foreground)_50%,var(--color-muted-foreground)_65%)] bg-size-[200%_100%] bg-clip-text text-transparent motion-reduce:bg-none motion-reduce:text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}
