import * as Primitive from "@ui-sdk/react/field";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export function FieldSet({
  className,
  ...props
}: ComponentProps<typeof Primitive.FieldSet>) {
  return (
    <Primitive.FieldSet
      className={cn("flex min-w-0 flex-col gap-4", className)}
      {...props}
    />
  );
}

export function FieldLegend({
  className,
  variant = "label",
  ...props
}: ComponentProps<typeof Primitive.FieldLegend> & {
  variant?: "legend" | "label";
}) {
  return (
    <Primitive.FieldLegend
      data-variant={variant}
      className={cn(
        "mb-1.5 data-[variant=label]:text-label data-[variant=legend]:text-base data-[variant=legend]:font-medium",
        className,
      )}
      {...props}
    />
  );
}

export function FieldGroup({
  className,
  ...props
}: ComponentProps<typeof Primitive.FieldGroup>) {
  return (
    <Primitive.FieldGroup
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-5",
        className,
      )}
      {...props}
    />
  );
}

const fieldVariants = cva("group/field flex w-full gap-2", {
  variants: {
    orientation: {
      vertical: "flex-col [&>:not([popover],.sr-only)]:w-full",
      horizontal:
        "flex-row items-center *:data-[slot=field-label]:flex-auto [&>[role=checkbox]]:mt-px",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
});

export function Field({
  className,
  orientation = "vertical",
  ...props
}: ComponentProps<typeof Primitive.Field> &
  VariantProps<typeof fieldVariants>) {
  return (
    <Primitive.Field
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  );
}

export function FieldLabel({
  className,
  ...props
}: ComponentProps<typeof Primitive.FieldLabel>) {
  return (
    <Primitive.FieldLabel
      className={cn(
        "flex w-fit items-center gap-2 text-label select-none group-data-disabled/field:opacity-50 data-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
