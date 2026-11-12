import { CenteredState } from "@fabula/ui/components/centered-state";
import { Button } from "@fabula/ui/primitives/button";
import { Skeleton } from "@fabula/ui/primitives/skeleton";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { useRetryPage } from "./use-retry-page";

export function Loading() {
  return (
    <section
      aria-label="Loading page"
      aria-busy="true"
      className="grid gap-6 py-4"
    >
      <div className="grid gap-2">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))] gap-5">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    </section>
  );
}

const backToOverview = (
  <Link className={buttonVariants({ variant: "link" })} to="/">
    Back to Overview
  </Link>
);

export function Failure({ reset }: { reset: () => void }) {
  return (
    <CenteredState title="Could not load this page">
      <Button onClick={useRetryPage(reset)}>Try again</Button>
      {backToOverview}
    </CenteredState>
  );
}

export function Missing() {
  return <CenteredState title="Page not found">{backToOverview}</CenteredState>;
}
