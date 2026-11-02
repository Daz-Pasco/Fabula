import { Input as InputPrimitive } from "@ui-sdk/react/input";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import { inputVariants } from "../variants/input";

export type InputProps = Omit<ComponentProps<"input">, "size" | "onChange"> &
  Pick<ComponentProps<typeof InputPrimitive>, "onValueChange" | "controller"> &
  VariantProps<typeof inputVariants>;

export function Input({
  className,
  value,
  defaultValue,
  variant = "default",
  ...props
}: InputProps) {
  return (
    <InputPrimitive
      data-slot="input"
      value={value === undefined ? undefined : String(value)}
      defaultValue={
        defaultValue === undefined ? undefined : String(defaultValue)
      }
      className={cn(inputVariants({ variant }), className)}
      {...props}
    />
  );
}
