import { EmptyState } from "@fabula/ui/components/empty-state";
import { Button } from "@fabula/ui/primitives/button";
import { Skeleton } from "@fabula/ui/primitives/skeleton";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { useRetryPage } from "../../app/use-retry-page";

const backToReader = (
  <Link
    to="/reader"
    className={buttonVariants({ variant: "outline", size: "sm" })}
  >
    Back to Reader
  </Link>
);

export function OpeningPublication() {
  return (
    <div role="status" className="flex h-dvh flex-col bg-background">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b px-3">
        <Skeleton className="h-4 w-48 rounded-md" />
      </div>
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        Opening…
      </div>
    </div>
  );
}

export function PublicationMissing() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center bg-background p-4">
      <EmptyState
        title="Text not found"
        description="It may have been deleted, or it belongs to someone else."
        action={backToReader}
      />
    </main>
  );
}

export function PublicationFailure({ reset }: { reset: () => void }) {
  const retry = useRetryPage(reset);

  return (
    <main className="flex h-dvh flex-col items-center justify-center bg-background p-4">
      <EmptyState
        title="Could not open this text"
        description="Check your connection and try again."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={retry}>
              Try again
            </Button>
            {backToReader}
          </div>
        }
      />
    </main>
  );
}
