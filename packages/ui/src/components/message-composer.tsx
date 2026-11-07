import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { Textarea } from "../primitives/textarea";

export function MessageComposer({
  isOpen,
  onSubmit,
  above,
  children,
  ...props
}: {
  isOpen: boolean;
  onSubmit: () => void;
  above?: ReactNode;
  children: ReactNode;
} & Pick<
  ComponentProps<typeof Textarea>,
  | "aria-label"
  | "placeholder"
  | "readOnly"
  | "maxLength"
  | "value"
  | "onValueChange"
>) {
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) field.current?.focus({ preventScroll: true });
  }, [isOpen]);

  return (
    <form
      className="m-3 mt-1 flex shrink-0 flex-col rounded-2xl bg-muted/60 p-2 ring-1 ring-transparent transition-[box-shadow,background-color] duration-200 focus-within:bg-popover focus-within:ring-foreground/25"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {above}
      <Textarea
        ref={field}
        rows={1}
        submitShortcut="enter"
        className="field-sizing-content max-h-36 min-h-9 resize-none overflow-y-auto rounded-none border-0 bg-transparent px-2 py-1.5 focus-visible:ring-0 dark:bg-transparent"
        {...props}
      />
      <div className="flex min-h-7 items-center justify-between gap-2 pl-2">
        {children}
      </div>
    </form>
  );
}
