import { Toggle } from "@ui-sdk/react/toggle";
import { CheckIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../utils/cn";

export function ToggleCover({
  cover,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Toggle>, "className" | "children"> & {
  cover: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Toggle
      data-slot="toggle-cover"
      className={cn(
        "group/choice flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg text-left transition-opacity outline-none focus-visible:ring-3 focus-visible:ring-focus data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span className="relative block w-full rounded-md ring-primary transition-shadow duration-150 group-data-pressed/choice:ring-2">
        {cover}
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-background/90 text-transparent ring-1 ring-foreground/15 transition-[background-color,color,box-shadow,scale] duration-250 ease-spring group-hover/choice:ring-primary/50 group-data-pressed/choice:scale-110 group-data-pressed/choice:bg-primary group-data-pressed/choice:text-primary-foreground group-data-pressed/choice:ring-primary"
        >
          <CheckIcon strokeWidth={3} className="size-3.5" />
        </span>
      </span>
      {children}
    </Toggle>
  );
}
