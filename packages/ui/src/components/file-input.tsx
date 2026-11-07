import * as Primitive from "@ui-sdk/react/file-input";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";
import { buttonVariants } from "../variants/button";

export {
  FileInput,
  type FileRejection,
  formatFileSize,
} from "@ui-sdk/react/file-input";

export function FileInputDropzone({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.FileInputDropzone>, "className"> & {
  className?: string;
}) {
  return (
    <Primitive.FileInputDropzone
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-dashed p-4 transition-colors data-drag-accept:border-primary data-drag-accept:bg-accent/40 data-drag-reject:border-destructive data-drag-reject:bg-destructive/5",
        className,
      )}
      {...props}
    />
  );
}

export function FileInputTrigger({
  className,
  variant = "outline",
  size = "sm",
  ...props
}: Omit<ComponentProps<typeof Primitive.FileInputTrigger>, "className"> &
  VariantProps<typeof buttonVariants> & { className?: string }) {
  return (
    <Primitive.FileInputTrigger
      className={cn(
        buttonVariants({ variant, size }),
        "data-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
