import { FilterChips } from "../../shared/filter-chips";
import type { LibrarySearch } from "./library-search";
import { readingStateOptions } from "./reading-state";

type Choice = NonNullable<LibrarySearch["state"]> | "";

const options: { value: Choice; label: string }[] = [
  { value: "", label: "All" },
  ...readingStateOptions,
];

export function StateFilter({
  value,
  onChange,
}: {
  value: LibrarySearch["state"];
  onChange: (value: LibrarySearch["state"]) => void;
}) {
  return (
    <FilterChips
      label="Reading status"
      value={value ?? ""}
      options={options}
      onChange={(state) => onChange(state || null)}
    />
  );
}
