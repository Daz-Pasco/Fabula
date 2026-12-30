import * as Primitive from "@ui-sdk/react/navigation-menu";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export const NavigationMenuItem = Primitive.NavigationMenuItem;

export function NavigationMenu({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.NavigationMenu>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.NavigationMenu
      className={cn(
        "group/navigation relative isolate [anchor-scope:--current-page]",
        className,
      )}
      {...props}
    />
  );
}

export function NavigationMenuList({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.NavigationMenuList>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.NavigationMenuList
      className={cn("flex gap-1", className)}
      {...props}
    />
  );
}

export function NavigationMenuLink({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.NavigationMenuLink>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.NavigationMenuLink
      className={cn(
        "text-muted-foreground hover:text-foreground aria-[current]:text-selected-foreground aria-[current]:[anchor-name:--current-page] not-supports-[anchor-name:--a]:aria-[current]:bg-selected",
        className,
      )}
      {...props}
    />
  );
}

export function NavigationMenuPills({ className }: { className: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-[anchor(top)] left-[anchor(left)] -z-10 h-[anchor-size(height)] w-[anchor-size(width)] bg-selected transition-[top,left,width,height] duration-350 ease-glide [position-anchor:--current-page] not-supports-[anchor-name:--a]:hidden",
          className,
        )}
      />
      <Primitive.NavigationMenuIndicator
        followHover
        className={cn(
          "pointer-events-none absolute top-(--active-item-top) left-(--active-item-left) -z-10 h-(--active-item-height) w-(--active-item-width) bg-foreground/6 opacity-0 transition-[top,left,width,height,opacity] duration-250 ease-spring not-data-visible:hidden group-hover/navigation:opacity-100 group-has-[[aria-current]:hover]/navigation:opacity-0",
          className,
        )}
      />
    </>
  );
}
