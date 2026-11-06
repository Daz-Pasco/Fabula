import {
  PopoverContent as Content,
  type PopoverTrigger,
} from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import { popupMotion } from "../variants/popup";

export {
  createPopoverController,
  Popover,
  PopoverClose,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";

export type PopoverController = NonNullable<
  ComponentProps<typeof PopoverTrigger>["controller"]
>;

export function PopoverContent({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  ...props
}: ComponentProps<typeof Content>) {
  return (
    <Content
      side={side}
      sideOffset={sideOffset}
      align={align}
      collisionPadding={12}
      className={cn(
        "z-50 grid max-h-(--available-height) w-80 max-w-[calc(100vw-1.5rem)] gap-4 overflow-y-auto rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-md outline-none",
        popupMotion,
        className,
      )}
      {...props}
    />
  );
}
