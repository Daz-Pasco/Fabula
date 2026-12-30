import { X } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Button } from "../primitives/button";
import { FloatingPanel } from "../primitives/floating-panel";
import { cn } from "../utils/cn";
import { type DotColor, type DotExpression, DotFace } from "./dot-face";

export function DotCard({
  color,
  face,
  name,
  about,
  label,
  isOpen,
  onOpenChange,
  isBusy = false,
  badge = null,
  modal,
  actions,
  children,
}: {
  color: DotColor;
  face: DotExpression;
  name: string;
  about?: string;
  label: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isBusy?: boolean;
  badge?: "done" | "attention" | null;
  modal: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const dot = useRef<HTMLButtonElement>(null);

  return (
    <div className="dot-card">
      <button
        ref={dot}
        type="button"
        aria-label={isOpen ? `Minimize ${name}` : label}
        aria-expanded={isOpen}
        data-open={isOpen || undefined}
        onClick={() => onOpenChange(!isOpen)}
        className="view-still-[assistant-dot] group/dot dot-card-dot rounded-full outline-none after:absolute after:-inset-1.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring/50"
      >
        <span className="block size-full rounded-full transition-[scale] duration-200 ease-glide group-hover/dot:scale-105 group-active/dot:scale-95">
          <DotFace color={color} face={face} isBusy={isBusy} />
        </span>
        {badge ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0 right-0 size-1/4 animate-pop-in rounded-full ring-2 ring-background",
              badge === "done" ? "bg-status-success" : "bg-status-warning",
            )}
          />
        ) : null}
      </button>
      <FloatingPanel
        aria-label={about ?? name}
        open={isOpen}
        onOpenChange={onOpenChange}
        modal={modal}
        persistentElements={() => (dot.current ? [dot.current] : [])}
        initialFocus="none"
        finalFocus={() => dot.current}
        className="view-still-[assistant] dot-card-panel"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-0.5 pr-3 pl-13.5">
            <h2 className="mr-auto flex min-w-0 items-baseline gap-2">
              <span className="truncate text-label">{name}</span>
              {about ? (
                <span className="truncate text-xs text-muted-foreground">
                  {about}
                </span>
              ) : null}
            </h2>
            {actions}
            <Button
              variant="muted"
              size="icon-sm"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
            >
              <X aria-hidden="true" />
            </Button>
          </header>
          {children}
        </div>
      </FloatingPanel>
    </div>
  );
}
