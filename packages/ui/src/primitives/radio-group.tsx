import {
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
  Radio as RadioPrimitive,
} from "@ui-sdk/react/radio";
import { CheckIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../utils/cn";

export function RadioGroup<Value extends string>({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive<Value>>) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

export function RadioCard({
  value,
  preview,
  children,
}: {
  value: string;
  preview: ReactNode;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className="block cursor-pointer rounded-xl p-2 ring-1 ring-foreground/10 transition-[box-shadow,background-color] hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-focus has-data-checked:ring-2 has-data-checked:ring-primary"
    >
      {preview}
      <span className="flex items-center gap-2 px-1 pt-2.5 pb-0.5 text-label [&_svg]:size-4">
        {children}
        <RadioPrimitive
          id={id}
          value={value}
          className="ml-auto flex size-4 items-center justify-center text-primary outline-none"
        >
          <RadioIndicator>
            <CheckIcon aria-hidden="true" />
          </RadioIndicator>
        </RadioPrimitive>
      </span>
    </label>
  );
}

export function RadioSwatch({
  value,
  label,
  children,
}: {
  value: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <RadioPrimitive
      value={value}
      aria-label={label}
      className="relative size-10 cursor-pointer rounded-full p-1 ring-2 ring-transparent transition-shadow duration-200 outline-none ring-inset after:absolute after:-inset-0.5 hover:ring-foreground/15 focus-visible:outline-3 focus-visible:outline-ring/50 data-checked:ring-primary"
    >
      {children}
    </RadioPrimitive>
  );
}
