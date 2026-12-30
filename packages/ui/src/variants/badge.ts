import { cva } from "class-variance-authority";

export const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border border-transparent px-1.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        accent: "bg-accent text-accent-foreground",
        secondary: "border-border bg-background text-foreground dark:bg-muted",
        muted: "bg-muted text-muted-text",
        success:
          "border-status-success/20 bg-status-success/10 text-status-success",
        destructive: "border-destructive/20 bg-destructive/10 text-destructive",
      },
      shape: {
        default: "",
        pill: "rounded-full px-2",
      },
    },
    defaultVariants: {
      variant: "accent",
      shape: "default",
    },
  },
);
