import { DragScroll } from "@fabula/ui/primitives/drag-scroll";
import type { ReactNode } from "react";

export function BookRow({ children }: { children: ReactNode }) {
  return (
    <DragScroll className="-m-2 scroll-px-2 p-2">
      <div className="grid w-max auto-cols-[9rem] grid-flow-col gap-5 sm:auto-cols-[10.5rem]">
        {children}
      </div>
    </DragScroll>
  );
}
