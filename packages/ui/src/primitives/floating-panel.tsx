import { Dialog, DialogContent, type DialogProps } from "@ui-sdk/react/dialog";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export function FloatingPanel({
  open,
  onOpenChange,
  modal = false,
  persistentElements,
  className,
  ...props
}: Pick<DialogProps, "open" | "onOpenChange" | "modal" | "persistentElements"> &
  Omit<ComponentProps<typeof DialogContent>, "inline" | "keepMounted">) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      modal={modal}
      persistentElements={persistentElements}
      closeOnOutsidePress={false}
    >
      <DialogContent
        inline
        keepMounted
        className={cn(
          "fixed z-40 flex flex-col overflow-hidden bg-popover text-popover-foreground outline-none",
          className,
        )}
        {...props}
      />
    </Dialog>
  );
}
