import * as Primitive from "@ui-sdk/react/segmented-control";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../utils/cn";

export function ChipGroup<Value extends string>({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof Primitive.SegmentedControl<Value>>,
  "className" | "children"
> & { className?: string; children?: ReactNode }) {
  return (
    <Primitive.SegmentedControl
      className={cn(
        "group/chips relative isolate flex w-fit items-center gap-1.5",
        className,
      )}
      {...props}
    >
      <Primitive.SegmentedControlIndicator className="pointer-events-none absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-control border border-primary/40 bg-selected transition-[top,left,width,height] duration-450 ease-glide not-data-visible:hidden data-[activation-direction=none]:transition-none" />
      {children}
    </Primitive.SegmentedControl>
  );
}

export function Chip({
  className,
  variant = "default",
  ...props
}: Omit<ComponentProps<typeof Primitive.SegmentedControlItem>, "className"> & {
  className?: string;
  variant?: "default" | "ghost";
}) {
  return (
    <Primitive.SegmentedControlItem
      className={cn(
        "inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-input px-3 text-action whitespace-nowrap transition-colors duration-200 outline-none not-data-checked:hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus data-checked:border-transparent data-checked:text-selected-foreground not-group-has-data-visible/chips:data-checked:border-primary/40 not-group-has-data-visible/chips:data-checked:bg-selected data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4",
        variant === "ghost"
          ? "border-transparent not-data-checked:text-muted-foreground not-data-checked:hover:text-foreground"
          : "dark:not-data-checked:bg-control",
        className,
      )}
      {...props}
    />
  );
}
