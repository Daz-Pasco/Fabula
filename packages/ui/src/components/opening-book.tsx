import { Toggle } from "@ui-sdk/react/toggle";
import type { ReactNode } from "react";
import { cn } from "../utils/cn";

const face =
  "absolute inset-0 overflow-hidden rounded-md ring-1 ring-foreground/10 backface-hidden";

export function OpeningBook({
  cover,
  children,
  className,
}: {
  cover: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Toggle
      data-slot="opening-book"
      className="group/volume block w-full cursor-grab rounded-md outline-none focus-visible:ring-3 focus-visible:ring-focus active:cursor-grabbing"
    >
      <span
        className={cn(
          "@container relative block aspect-2/3 w-full rounded-md shadow-lg transition-[translate,rotate,scale] duration-700 ease-glide perspective-[1400px] transform-3d",
          className,
        )}
      >
        <span className="absolute inset-0 flex flex-col justify-center overflow-hidden rounded-md bg-page bg-linear-to-r from-black/15 to-transparent to-12% p-[10cqw] text-left font-serif text-[8cqw]/[1.4] text-neutral-900 ring-1 ring-black/10">
          {children}
        </span>
        <span className="absolute inset-0 origin-left transition-transform duration-700 ease-glide transform-3d group-hover/volume:-rotate-y-180 group-focus-visible/volume:-rotate-y-180 group-data-pressed/volume:-rotate-y-180">
          <span className={face}>{cover}</span>
          <span aria-hidden="true" className={cn(face, "rotate-y-180")}>
            {cover}
          </span>
        </span>
      </span>
    </Toggle>
  );
}
