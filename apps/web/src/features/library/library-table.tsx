import type { LibraryEntry } from "@fabula/contracts/library";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@fabula/ui/primitives/dropdown-menu";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fabula/ui/primitives/table";
import { buttonVariants } from "@fabula/ui/variants/button";
import {
  type ColumnVisibilityState,
  functionalUpdate,
  type OnChangeFn,
  useTable,
} from "@tanstack/react-table";
import { Columns3 } from "lucide-react";
import type { ReactNode } from "react";
import type { EntryDialogControllers } from "./entry-dialog-controllers";
import { libraryColumns, libraryFeatures } from "./library-columns";
import {
  type ChangeLibrarySearch,
  type LibrarySearch,
  librarySearchSchema,
} from "./library-search";
import { RowActions } from "./row-actions";
import { SortButton } from "./sort-button";

const ariaSort = { asc: "ascending", desc: "descending" } as const;

export function LibraryTable({
  entries,
  isPending,
  order: { sort, desc },
  onOrderChange,
  columnVisibility,
  onColumnVisibilityChange,
  dialogs,
  footer,
}: {
  entries: LibraryEntry[];
  isPending: boolean;
  order: Pick<LibrarySearch, "sort" | "desc">;
  onOrderChange: ChangeLibrarySearch;
  columnVisibility: ColumnVisibilityState;
  onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState>;
  dialogs: EntryDialogControllers;
  footer: ReactNode;
}) {
  const sorting = [{ id: sort, desc }];
  const table = useTable({
    features: libraryFeatures,
    columns: libraryColumns,
    data: entries,
    getRowId: (entry) => entry.id,
    manualSorting: true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    state: { sorting, columnVisibility },
    onColumnVisibilityChange,
    onSortingChange: (updater) => {
      const [next] = functionalUpdate(updater, sorting);

      if (next) {
        onOrderChange({
          sort: librarySearchSchema.shape.sort.parse(next.id),
          desc: next.desc,
        });
      }
    },
  });

  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
      <Table>
        <TableCaption className="sr-only">Your reading library</TableCaption>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="bg-muted/40">
              {group.headers.map((header) => {
                const direction = header.column.getIsSorted();

                return (
                  <TableHead
                    key={header.id}
                    className="first:pl-4"
                    aria-sort={direction ? ariaSort[direction] : "none"}
                  >
                    <SortButton
                      direction={direction}
                      onToggle={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                    </SortButton>
                  </TableHead>
                );
              })}
              <TableHead className="w-14 pr-4 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Columns"
                    className={buttonVariants({
                      variant: "muted",
                      size: "icon-xs",
                    })}
                  >
                    <Columns3 aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Columns</DropdownMenuLabel>
                      {table
                        .getAllLeafColumns()
                        .filter((column) => column.getCanHide())
                        .map((column) => (
                          <DropdownMenuCheckboxItem
                            key={column.id}
                            value={column.id}
                            checked={column.getIsVisible()}
                            onCheckedChange={(checked) =>
                              column.toggleVisibility(checked)
                            }
                          >
                            {String(column.columnDef.header)}
                          </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableHead>
            </TableRow>
          ))}
        </TableHeader>
        <TableBody
          aria-busy={isPending}
          inert={isPending}
          className="transition-opacity duration-300 aria-busy:opacity-50 aria-busy:delay-150"
        >
          {table.getRowModel().rows.map((row, index) => (
            <TableRow
              key={row.id}
              className="view-item animate-fade-up"
              style={{
                animationDelay: `${index * 30}ms`,
                viewTransitionName: `book-${row.original.work.id}`,
              }}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className="first:pl-4">
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
              <TableCell className="pr-4 text-right">
                <RowActions entry={row.original} dialogs={dialogs} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {footer}
    </div>
  );
}
