import { ScrollAreaViewport as ViewportPrimitive } from "@ui-sdk/react/scroll-area";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export {
  createScrollAreaController,
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollToEnd,
} from "@ui-sdk/react/scroll-area";

export function ScrollAreaViewport({
  className,
  ...props
}: Omit<ComponentProps<typeof ViewportPrimitive>, "className"> & {
  className?: string;
}) {
  return (
    <ViewportPrimitive
      className={cn(
        "size-full outline-none focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}
