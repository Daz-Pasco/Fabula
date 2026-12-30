import { cva } from "class-variance-authority";

export const listItem =
  "flex items-center gap-2 rounded-lg px-2.5 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-focus [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const listItemVariants = cva(listItem, {
  variants: {
    active: {
      true: "bg-selected font-medium text-selected-foreground",
      false: "text-muted-foreground hover:bg-muted hover:text-foreground",
    },
    size: {
      default: "h-8",
      lg: "h-10",
    },
  },
  defaultVariants: {
    active: false,
    size: "default",
  },
});
