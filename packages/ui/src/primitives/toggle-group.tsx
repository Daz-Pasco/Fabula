import {
  Toggle,
  ToggleGroup as ToggleGroupPrimitive,
} from "@ui-sdk/react/toggle";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export function ToggleGroup<Value extends string>({
  className,
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive<Value>>) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn("flex w-fit flex-wrap items-center gap-1.5", className)}
      {...props}
    />
  );
}

export function ToggleGroupItem({
  size = "default",
  className,
  ...props
}: Omit<ComponentProps<typeof Toggle>, "className"> & {
  size?: "default" | "lg";
  className?: string;
}) {
  return (
    <Toggle
      data-slot="toggle-group-item"
      data-size={size}
      className={cn(
        "inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-input bg-transparent px-3 text-action whitespace-nowrap transition-[color,background-color,border-color,scale] duration-200 ease-spring outline-none active:scale-95 data-[size=lg]:h-10 data-[size=lg]:px-4 not-data-pressed:hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50 data-pressed:border-primary/40 data-pressed:bg-selected data-pressed:text-selected-foreground dark:bg-control [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}
