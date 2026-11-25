import {
  createPopoverController,
  type PopoverController,
} from "@fabula/ui/primitives/popover";
import { type RefObject, useRef, useState } from "react";

export function useContentsPanel(book: RefObject<HTMLElement | null>) {
  const [controller] = useState<PopoverController>(() =>
    createPopoverController(),
  );
  const [isOpen, setIsOpen] = useState(false);
  const hasJumped = useRef(false);

  return {
    controller,
    isOpen,
    change(next: boolean) {
      hasJumped.current = false;
      setIsOpen(next);
    },
    closeForJump() {
      if (!isOpen) return;

      hasJumped.current = true;
      setIsOpen(false);
    },
    finalFocus: () => (hasJumped.current ? book.current : undefined),
  };
}
