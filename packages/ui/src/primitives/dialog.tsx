import * as DialogPrimitive from "@ui-sdk/react/dialog";
import { XIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import { buttonVariants } from "../variants/button";

export {
  createDialogController,
  Dialog,
  DialogClose,
  type DialogProps,
  DialogTrigger,
} from "@ui-sdk/react/dialog";

function DialogOverlay({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogBackdrop>) {
  return (
    <DialogPrimitive.DialogBackdrop
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/40 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

type ContentProps<Payload> = ComponentProps<
  typeof DialogPrimitive.DialogContent<Payload>
>;

export function DialogContent<Payload = unknown>({
  className,
  children,
  closeLabel = "Close",
  ...props
}: Omit<ContentProps<Payload>, "children"> & {
  children?: ContentProps<Payload>["children"];
  closeLabel?: string;
}) {
  return (
    <>
      <DialogOverlay />
      <DialogPrimitive.DialogContent
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100svh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 overflow-y-auto rounded-xl bg-popover p-5 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none transition-[opacity,scale] duration-200 ease-glide sm:max-w-sm data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
          className,
        )}
        {...props}
      >
        {(state) => (
          <>
            {typeof children === "function" ? children(state) : children}
            <DialogPrimitive.DialogClose
              className={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
                className: "absolute top-2 right-2",
              })}
            >
              <XIcon aria-hidden="true" />
              <span className="sr-only">{closeLabel}</span>
            </DialogPrimitive.DialogClose>
          </>
        )}
      </DialogPrimitive.DialogContent>
    </>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-wrap justify-end gap-2", className)}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogTitle>) {
  return (
    <DialogPrimitive.DialogTitle
      className={cn("pr-8 text-lg leading-snug font-medium", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogDescription>) {
  return (
    <DialogPrimitive.DialogDescription
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
