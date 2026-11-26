import { PageHeader } from "@fabula/ui/components/page-header";
import { buttonVariants } from "@fabula/ui/variants/button";
import {
  createFileRoute,
  Link,
  stripSearchParams,
} from "@tanstack/react-router";
import { pageTitle } from "../app/page-title";
import { Documents } from "../features/reading-room/documents/documents";
import { loadReadingRoom } from "../features/reading-room/load-reading-room";
import { RecentBooks } from "../features/reading-room/recent-books";
import { pageSearchSchema } from "../shared/page-search";

export const Route = createFileRoute("/_app/reader")({
  validateSearch: pageSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: ({ context, deps: { page } }) => loadReadingRoom(context, page),
  head: () => pageTitle("Reader"),
  component: ReadingRoom,
});

function ReadingRoom() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <PageHeader
        title="Reader"
        description="Continue a book from the catalog or open your own documents."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/library"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              My library
            </Link>
            <Link
              to="/explore"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Explore catalog
            </Link>
          </div>
        }
      />
      <RecentBooks />
      <Documents
        page={page}
        onPageChange={(next) =>
          void navigate({ search: { page: next }, resetScroll: false })
        }
      />
    </div>
  );
}
