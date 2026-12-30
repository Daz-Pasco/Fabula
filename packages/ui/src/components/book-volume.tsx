import type { ReactNode } from "react";
import { cn } from "../utils/cn";

const cover =
  "relative block size-full origin-left overflow-hidden rounded-[inherit] bg-muted shadow-xs ring-1 ring-foreground/10 transition-[transform,box-shadow] duration-600 ease-glide group-hover/book:-rotate-y-32 group-hover/book:shadow-lg group-focus-visible/book:-rotate-y-32 group-active/book:-rotate-y-32";

const light =
  "pointer-events-none absolute inset-0 bg-linear-to-r from-black/25 via-white/20 via-6% to-transparent to-35% opacity-0 transition-opacity duration-400 group-hover/book:opacity-100 group-focus-visible/book:opacity-100 group-active/book:opacity-100";

const pages =
  "absolute inset-y-[1%] right-[1.5%] left-0 rounded-[inherit] rounded-l-none bg-page bg-[repeating-linear-gradient(to_right,transparent_0_2px,var(--page-edge)_2px_3px)] opacity-0 shadow-md transition-opacity duration-300 group-hover/book:opacity-100 group-focus-visible/book:opacity-100 group-active/book:opacity-100";

export function BookVolume({
  children,
  viewTransitionName,
  className,
}: {
  children: ReactNode;
  viewTransitionName?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative block aspect-2/3 w-full rounded-md perspective-[1600px]",
        className,
      )}
      style={{ viewTransitionName }}
    >
      <span aria-hidden="true" className={pages} />
      <span className={cover}>
        {children}
        <span aria-hidden="true" className={light} />
      </span>
    </span>
  );
}
