import { EmptyState } from "@fabula/ui/components/empty-state";
import { Button } from "@fabula/ui/primitives/button";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { Library } from "lucide-react";

export function LibraryEmpty({
  isFiltered,
  onShowAll,
}: {
  isFiltered: boolean;
  onShowAll: () => void;
}) {
  return (
    <EmptyState
      icon={<Library aria-hidden="true" />}
      title={isFiltered ? "No books with this status" : "Your library is empty"}
      description={
        isFiltered
          ? "Try choosing a different reading status or clearing filters."
          : "Explore the catalog to add your first book."
      }
      action={
        isFiltered ? (
          <Button variant="outline" onClick={onShowAll}>
            Show all books
          </Button>
        ) : (
          <Link
            to="/explore"
            className={buttonVariants({ variant: "outline" })}
          >
            Explore catalog
          </Link>
        )
      }
    />
  );
}
