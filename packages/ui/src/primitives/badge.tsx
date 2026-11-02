import { type RenderProp, renderElement } from "@ui-sdk/react/primitive";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import { badgeVariants } from "../variants/badge";

export function Badge({
  className,
  variant = "accent",
  shape = "default",
  render,
  ...props
}: ComponentProps<"span"> & { render?: RenderProp } & VariantProps<
    typeof badgeVariants
  >) {
  return renderElement(
    "span",
    {
      "data-slot": "badge",
      "data-variant": variant,
      className: cn(badgeVariants({ variant, shape }), className),
      ...props,
    },
    render,
    { slot: "badge", variant },
  );
}
