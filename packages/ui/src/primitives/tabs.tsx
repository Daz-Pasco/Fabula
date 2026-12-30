import * as Primitive from "@ui-sdk/react/tabs";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  segmentedItem,
  segmentedMarker,
  segmentedTrack,
} from "../variants/segmented";

export { Tabs, TabsPanel } from "@ui-sdk/react/tabs";

export function TabsList({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Primitive.TabsList>, "className" | "children"> & {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Primitive.TabsList
      className={cn("group/tabs", segmentedTrack, className)}
      {...props}
    >
      <Primitive.TabsIndicator
        className={cn(
          segmentedMarker,
          "top-(--active-tab-top) left-(--active-tab-left) h-(--active-tab-height) w-(--active-tab-width)",
        )}
      />
      {children}
    </Primitive.TabsList>
  );
}

export function TabsTab({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.TabsTab>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.TabsTab
      className={cn(
        segmentedItem,
        "data-selected:text-selected-foreground not-group-has-data-visible/tabs:data-selected:bg-selected",
        className,
      )}
      {...props}
    />
  );
}
