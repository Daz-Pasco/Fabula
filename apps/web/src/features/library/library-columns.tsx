import type { LibraryEntry } from "@fabula/contracts/library";
import { Link } from "@tanstack/react-router";
import {
  columnVisibilityFeature,
  createColumnHelper,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";
import { BookCover } from "../../shared/books/book-cover";
import type { LibrarySearch } from "./library-search";
import { ReadingStateBadge } from "./reading-state-badge";
import { UpdatedDate } from "./updated-date";

export const libraryFeatures = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
});

const helper = createColumnHelper<typeof libraryFeatures, LibraryEntry>();

const order = (id: LibrarySearch["sort"]) => id;

export const libraryColumns = helper.columns([
  helper.accessor((entry) => entry.work.title, {
    id: order("title"),
    header: "Book",
    enableHiding: false,
    cell: ({ row: { original: entry } }) => (
      <Link
        to="/works/$workId"
        params={{ workId: entry.work.id }}
        className="group/book flex min-w-56 items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-focus"
      >
        <span aria-hidden="true" className="w-8 shrink-0">
          <BookCover
            work={entry.work}
            flies={false}
            size="small"
            className="rounded-sm"
          />
        </span>
        <span className="min-w-0">
          <span className="line-clamp-1 font-medium transition-colors group-hover/book:text-link">
            {entry.work.title}
          </span>
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {entry.work.authors.join(", ")}
          </span>
        </span>
      </Link>
    ),
  }),
  helper.accessor("state", {
    id: order("state"),
    header: "Status",
    cell: ({ getValue }) => <ReadingStateBadge state={getValue()} />,
  }),
  helper.accessor("rating", {
    id: order("rating"),
    header: "Rating",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {getValue() ? `${getValue()} / 5` : "—"}
      </span>
    ),
  }),
  helper.accessor("updatedAt", {
    id: order("updatedAt"),
    header: "Updated",
    cell: ({ getValue }) => <UpdatedDate value={getValue()} />,
  }),
]);
