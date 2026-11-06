import * as DrawerPrimitive from "@ui-sdk/react/drawer";
import { XIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../utils/cn";
import { buttonVariants } from "../variants/button";

export function Sheet({
  side = "right",
  ...props
}: ComponentProps<typeof DrawerPrimitive.Drawer>) {
  return <DrawerPrimitive.Drawer side={side} {...props} />;
}

export const SheetTrigger = DrawerPrimitive.DrawerTrigger;

export function SheetContent({
  className,
  children,
  closeLabel = "Close",
  ...props
}: Omit<ComponentProps<typeof DrawerPrimitive.DrawerContent>, "children"> & {
  children?: ReactNode;
  closeLabel?: string;
}) {
  return (
    <>
      <DrawerPrimitive.DrawerBackdrop className="bg-black/40" />
      <DrawerPrimitive.DrawerContent
        className={cn(
          "relative flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg outline-none data-[side=bottom]:h-auto data-[side=bottom]:w-full data-[side=bottom]:border-t data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:sm:max-w-sm data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:sm:max-w-sm data-[side=top]:h-auto data-[side=top]:w-full data-[side=top]:border-b",
          className,
        )}
        {...props}
      >
        {children}
        <DrawerPrimitive.DrawerClose
          className={buttonVariants({
            variant: "ghost",
            size: "icon-sm",
            className: "absolute top-3 right-3",
          })}
        >
          <XIcon aria-hidden="true" />
          <span className="sr-only">{closeLabel}</span>
        </DrawerPrimitive.DrawerClose>
      </DrawerPrimitive.DrawerContent>
    </>
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-col gap-0.5 p-4", className)} {...props} />
  );
}

export function SheetTitle({
  className,
  ...props
}: ComponentProps<typeof DrawerPrimitive.DrawerTitle>) {
  return (
    <DrawerPrimitive.DrawerTitle
      className={cn("text-base font-medium text-foreground", className)}
      {...props}
    />
  );
}
