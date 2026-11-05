import { createParts } from "@ui-sdk/react/primitive";
import type { ComponentProps } from "react";
import { dragScroll } from "../behaviors/drag-scroll";
import { cn } from "../utils/cn";

const { Root } = createParts(dragScroll, { root: "div" });

export function DragScroll({
  className,
  ...props
}: Omit<ComponentProps<typeof Root>, "className"> & { className?: string }) {
  return (
    <Root
      className={cn(
        "min-w-0 overflow-x-auto scroll-smooth scrollbar-none select-none data-dragging:cursor-grabbing data-dragging:*:pointer-events-none",
        className,
      )}
      {...props}
    />
  );
}
