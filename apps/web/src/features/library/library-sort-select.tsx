import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import type { LibrarySearch } from "./library-search";

type Order = Pick<LibrarySearch, "sort" | "desc">;

const options: (Order & { label: string })[] = [
  { sort: "updatedAt", desc: true, label: "Recently updated" },
  { sort: "title", desc: false, label: "Title" },
  { sort: "rating", desc: true, label: "Highest rated" },
];

export function LibrarySortSelect({
  value,
  onChange,
}: {
  value: Order;
  onChange: (order: Order) => void;
}) {
  return (
    <Select
      value={
        options.find(
          ({ sort, desc }) => sort === value.sort && desc === value.desc,
        ) ?? null
      }
      itemToValue={(option) => option.sort}
      itemToLabel={(option) => option.label}
      onValueChange={(option) => {
        if (option !== null) onChange({ sort: option.sort, desc: option.desc });
      }}
    >
      <SelectTrigger aria-label="Sort library" variant="ghost">
        <SelectValue placeholder="Custom order" />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.sort} value={option}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
