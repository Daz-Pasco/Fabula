import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export function Swap<State extends string>({
  state,
  options,
  className,
}: {
  state: State;
  options: Record<State, ReactNode>;
  className?: string;
}) {
  return (
    <span className={cn("inline-grid items-center gap-[inherit]", className)}>
      {Object.entries<ReactNode>(options).map(([name, content]) => (
        <span
          key={name}
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-[inherit] transition-[opacity,filter,scale,visibility] duration-250 ease-glide",
            name === state
              ? "visible scale-100 opacity-100 blur-none"
              : "invisible scale-90 opacity-0 blur-xs",
          )}
        >
          {content}
        </span>
      ))}
    </span>
  );
}
