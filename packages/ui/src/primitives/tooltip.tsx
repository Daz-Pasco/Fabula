import * as Primitive from "@ui-sdk/react/tooltip";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export {
  createTooltipController,
  Tooltip,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";

export function TooltipContent<Payload = unknown>({
  className,
  side = "top",
  sideOffset = 4,
  sliding = false,
  ...props
}: Omit<
  ComponentProps<typeof Primitive.TooltipContent<Payload>>,
  "className"
> & { className?: string; sliding?: boolean }) {
  return (
    <Primitive.TooltipContent
      side={side}
      sideOffset={sideOffset}
      className={cn(
        "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-xl border bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-lg transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
        sliding
          ? "transition-[opacity,scale,left,top] duration-250 ease-glide"
          : "data-instant:transition-none",
        className,
      )}
      {...props}
    />
  );
}
