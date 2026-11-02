import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export function Textarea({
  className,
  value,
  defaultValue,
  ...props
}: Omit<ComponentProps<"textarea">, "onSubmit" | "onChange"> &
  Pick<
    ComponentProps<typeof TextareaPrimitive>,
    "onValueChange" | "controller" | "submitShortcut"
  >) {
  return (
    <TextareaPrimitive
      data-slot="textarea"
      value={value === undefined ? undefined : String(value)}
      defaultValue={
        defaultValue === undefined ? undefined : String(defaultValue)
      }
      className={cn(
        "flex min-h-16 w-full rounded-control border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-control",
        className,
      )}
      {...props}
    />
  );
}
