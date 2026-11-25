import { Button } from "@fabula/ui/primitives/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { useHydrated } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { type ReactNode, useState } from "react";
import { BrandMark } from "../../app/brand";
import { useSession } from "../../app/session";
import { useSignOut } from "../../app/use-sign-out";

const steps = [1, 2];

export function StepLayout({
  step,
  title,
  description,
  children,
  actions,
  books,
}: {
  step: 1 | 2;
  title: string;
  description: string;
  children: ReactNode;
  actions: ReactNode;
  books: ReactNode;
}) {
  return (
    <main className="grid min-h-svh bg-background text-foreground max-lg:content-start max-lg:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(34rem,46vw)]">
      <div className="relative z-10 flex min-w-0 flex-col gap-10 px-5 py-5 sm:px-8 lg:sticky lg:top-0 lg:order-last lg:h-fit lg:min-h-svh lg:px-16 lg:py-10">
        <Header />
        <div className="flex flex-col gap-8 lg:my-auto">
          <div className="flex flex-col gap-4">
            <div
              role="img"
              aria-label={`Step ${step} of ${steps.length}`}
              className="flex gap-1.5"
            >
              {steps.map((number) => (
                <span
                  key={number}
                  className={
                    number <= step
                      ? "h-1 w-10 rounded-full bg-primary"
                      : "h-1 w-10 rounded-full bg-foreground/12"
                  }
                />
              ))}
            </div>
            <StepTitle>{title}</StepTitle>
            <p className="max-w-prose text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
        <div className="flex items-center gap-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:bg-background max-lg:p-4">
          {actions}
        </div>
      </div>
      {books}
    </main>
  );
}

function Header() {
  const { user } = useSession();
  const signOut = useSignOut();

  return (
    <header className="flex items-center justify-between gap-4">
      <Tooltip>
        <TooltipTrigger
          render={<Button variant="muted" size="icon-lg" />}
          aria-label="Sign out"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
          className="-ml-2.5"
        >
          <LogOut aria-hidden="true" className="rotate-180" />
        </TooltipTrigger>
        <TooltipContent side="bottom">Sign out {user.email}</TooltipContent>
      </Tooltip>
      <span className="flex items-center gap-2.5 text-label">
        <BrandMark className="size-6" />
        Fabula
      </span>
    </header>
  );
}

const takeFocus = (title: HTMLElement | null) =>
  title?.focus({ preventScroll: true });

function StepTitle({ children }: { children: string }) {
  const isHydrated = useHydrated();
  const [isReached] = useState(isHydrated);

  return (
    <h1
      ref={isReached ? takeFocus : undefined}
      tabIndex={-1}
      className="text-display text-balance outline-none"
    >
      {children}
    </h1>
  );
}
