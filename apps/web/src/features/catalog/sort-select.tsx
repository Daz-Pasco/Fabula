import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import type { ExploreSearch } from "./explore-search";

const options: { value: ExploreSearch["sort"]; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "title", label: "Title A–Z" },
  { value: "year", label: "Newest first" },
];

export function SortSelect({
  value,
  onChange,
}: {
  value: ExploreSearch["sort"];
  onChange: (value: ExploreSearch["sort"]) => void;
}) {
  return (
    <Select
      value={value}
      items={options}
      onValueChange={(sort) => {
        if (sort !== null) onChange(sort);
      }}
    >
      <SelectTrigger aria-label="Sort catalog" variant="ghost">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
