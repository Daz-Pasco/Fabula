import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import { type ExploreSearch, pageLimits } from "./explore-search";

const options: { label: string; value: ExploreSearch["maxPages"] }[] = [
  { value: null, label: "Any length" },
  ...pageLimits.map((value) => ({ value, label: `Up to ${value} pages` })),
];

export function LengthSelect({
  value,
  onChange,
}: {
  value: ExploreSearch["maxPages"];
  onChange: (value: ExploreSearch["maxPages"]) => void;
}) {
  return (
    <Select
      value={options.find((option) => option.value === value) ?? null}
      itemToValue={(option) => String(option.value ?? "any")}
      itemToLabel={(option) => option.label}
      onValueChange={(option) => {
        if (option !== null) onChange(option.value);
      }}
    >
      <SelectTrigger aria-label="Maximum page count" variant="ghost">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value ?? "any"} value={option}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
