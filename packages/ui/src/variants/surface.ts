import { cva } from "class-variance-authority";

export const surfaceVariants = cva("text-card-foreground", {
  variants: {
    variant: {
      card: "rounded-xl bg-card ring-1 ring-foreground/10",
      muted: "rounded-xl bg-muted/50",
      outline: "rounded-xl border border-border",
    },
    padding: {
      none: "",
      sm: "p-3",
      default: "p-4",
    },
  },
  defaultVariants: {
    variant: "card",
    padding: "default",
  },
});
