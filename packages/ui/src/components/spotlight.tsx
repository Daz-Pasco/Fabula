import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts";
import { ArrowUpRightIcon, SearchIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

const shortcut = "mod+k";

export function useSpotlightShortcut(open: () => void) {
  useShortcut(shortcut, open, { description: "Search" });

  return useShortcutHint(shortcut);
}

export function SpotlightDialog({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogBackdrop className="fixed inset-0 z-50 bg-background/40 backdrop-blur-md transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0" />
      <DialogContent className="fixed inset-x-0 top-0 z-50 mx-auto my-[4vh] max-h-[calc(100dvh-8vh)] w-[min(46rem,calc(100%-2rem))] text-foreground outline-none transition-[opacity,scale] duration-200 ease-glide data-starting-style:scale-97 data-starting-style:opacity-0 data-ending-style:scale-97 data-ending-style:opacity-0 sm:my-[10vh] sm:max-h-[calc(100dvh-20vh)]">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Spotlight({
  placeholder,
  notice,
  empty,
  children,
  ...props
}: Pick<
  ComponentProps<typeof Command>,
  "query" | "onQueryChange" | "filter" | "status"
> & {
  placeholder: string;
  notice: ReactNode;
  empty: ReactNode;
  children: ReactNode;
}) {
  return (
    <Command className="flex max-h-[inherit] flex-col gap-6" {...props}>
      <div className="flex h-16 shrink-0 items-center gap-3 rounded-control border bg-popover px-6 shadow-lg transition-colors focus-within:border-ring">
        <SearchIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <CommandInput
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={240}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
        />
        <DialogClose
          aria-label="Close"
          className="shrink-0 cursor-pointer rounded-control-sm border bg-muted px-2.5 py-1 text-action text-muted-text transition-colors outline-none hover:bg-secondary-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-focus"
        >
          Esc
        </DialogClose>
      </div>
      <p role="status" className="text-center text-sm empty:sr-only">
        {notice}
      </p>
      <CommandList className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain outline-none">
        {children}
      </CommandList>
      <CommandEmpty className="py-12 text-center text-sm empty:p-0">
        {empty}
      </CommandEmpty>
    </Command>
  );
}

export function SpotlightGroup({
  label,
  columns = 1,
  children,
}: {
  label: string;
  columns?: 1 | 2;
  children: ReactNode;
}) {
  return (
    <CommandGroup className="flex flex-col gap-2">
      <CommandGroupLabel className="px-1 text-xs font-medium">
        {label}
      </CommandGroupLabel>
      <div
        className={
          columns === 2 ? "grid gap-2 sm:grid-cols-2" : "flex flex-col gap-1.5"
        }
      >
        {children}
      </div>
    </CommandGroup>
  );
}

export function SpotlightItem({
  value,
  title,
  detail,
  media,
  disabled,
  onSelect,
}: {
  value: string;
  title: string;
  detail?: string;
  media: ReactNode;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem
      value={value}
      label={title}
      keywords={detail ? [detail] : undefined}
      disabled={disabled}
      onSelect={onSelect}
      className="group flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border bg-popover px-3.5 py-2 text-left transition-colors outline-none hover:bg-muted data-highlighted:border-ring data-highlighted:bg-muted data-disabled:pointer-events-none"
    >
      <span
        aria-hidden="true"
        className="flex min-h-7 w-7 shrink-0 items-center justify-center text-muted-text [&_svg]:size-4"
      >
        {media}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-label">{title}</span>
        {detail ? (
          <span className="truncate text-xs text-muted-text">{detail}</span>
        ) : null}
      </span>
      <ArrowUpRightIcon
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground transition-[translate,color] group-hover:text-foreground group-data-highlighted:translate-x-0.5 group-data-highlighted:-translate-y-0.5 group-data-highlighted:text-foreground"
      />
    </CommandItem>
  );
}
