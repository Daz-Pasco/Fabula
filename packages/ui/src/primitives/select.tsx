import * as Primitive from "@ui-sdk/react/select";
import type { VariantProps } from "class-variance-authority";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../utils/cn";
import { inputVariants } from "../variants/input";
import { popupMotion } from "../variants/popup";

export const Select = Primitive.Select;

export function SelectLabel({
  className,
  ...props
}: ComponentProps<typeof Primitive.SelectLabel>) {
  return (
    <Primitive.SelectLabel
      className={cn("text-label select-none", className)}
      {...props}
    />
  );
}

export function SelectValue({
  className,
  ...props
}: ComponentProps<typeof Primitive.SelectValue>) {
  return (
    <Primitive.SelectValue
      className={cn("min-w-0 flex-1 truncate text-left", className)}
      {...props}
    />
  );
}

export function SelectTrigger({
  className,
  variant = "default",
  children,
  ...props
}: Omit<ComponentProps<typeof Primitive.SelectTrigger>, "children"> &
  VariantProps<typeof inputVariants> & { children?: ReactNode }) {
  return (
    <Primitive.SelectTrigger
      className={cn(
        inputVariants({ variant }),
        "group/select-trigger flex w-fit items-center justify-between gap-1.5 pr-2 text-sm whitespace-nowrap select-none data-placeholder:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none size-4 text-muted-foreground transition-transform duration-200 ease-glide group-data-open/select-trigger:rotate-180"
      />
    </Primitive.SelectTrigger>
  );
}

export function SelectContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof Primitive.SelectContent>) {
  return (
    <Primitive.SelectContent
      sideOffset={sideOffset}
      className={cn(
        "z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none",
        popupMotion,
        className,
      )}
      {...props}
    />
  );
}

export function SelectItem<T>({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Primitive.SelectItem<T>>, "children"> & {
  children?: ReactNode;
}) {
  return (
    <Primitive.SelectItem
      {...props}
      className={cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
    >
      <Primitive.SelectItemText className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
        {children}
      </Primitive.SelectItemText>
      <Primitive.SelectItemIndicator className="pointer-events-none absolute right-2">
        <CheckIcon aria-hidden="true" className="size-4" />
      </Primitive.SelectItemIndicator>
    </Primitive.SelectItem>
  );
}
