import * as Primitive from "@ui-sdk/react/segmented-control";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import {
  segmentedItem,
  segmentedMarker,
  segmentedTrack,
} from "../variants/segmented";

export function SegmentedControl<Value extends string = string>({
  className,
  ...props
}: Omit<
  ComponentProps<typeof Primitive.SegmentedControl<Value>>,
  "className"
> & { className?: string }) {
  return (
    <Primitive.SegmentedControl
      data-slot="segmented-control"
      className={cn("group/segmented", segmentedTrack, className)}
      {...props}
    />
  );
}

export function SegmentedControlIndicator({
  className,
  ...props
}: Omit<
  ComponentProps<typeof Primitive.SegmentedControlIndicator>,
  "className"
> & { className?: string }) {
  return (
    <Primitive.SegmentedControlIndicator
      data-slot="segmented-control-indicator"
      className={cn(
        segmentedMarker,
        "top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width)",
        className,
      )}
      {...props}
    />
  );
}

export function SegmentedControlItem({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.SegmentedControlItem>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.SegmentedControlItem
      data-slot="segmented-control-item"
      className={cn(
        segmentedItem,
        "data-checked:text-selected-foreground not-group-has-data-visible/segmented:data-checked:bg-selected",
        className,
      )}
      {...props}
    />
  );
}
