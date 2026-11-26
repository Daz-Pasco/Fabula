import { EmptyState } from "@fabula/ui/components/empty-state";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";

export function NothingOpened() {
  return (
    <EmptyState
      title="No books opened in the reader yet"
      description="Pick a book from Explore or your library and select “Open in the reader”."
      icon={<BookOpen aria-hidden="true" />}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            to="/explore"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Explore
          </Link>
          <Link
            to="/library"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            My library
          </Link>
        </div>
      }
    />
  );
}
