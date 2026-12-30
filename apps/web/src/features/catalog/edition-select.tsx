import type { Edition } from "@fabula/contracts/catalog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import { editionLabel } from "./edition-names";

export function EditionSelect({
  editions,
  value,
  onChange,
}: {
  editions: Edition[];
  value: string;
  onChange: (editionId: string) => void;
}) {
  const options = editions.map((edition) => ({
    value: edition.id,
    label: editionLabel(edition),
  }));
  const distinct = new Set(options.map(({ label }) => label));
  if (distinct.size < options.length) {
    for (const [index, option] of options.entries()) {
      option.label = `Edition ${index + 1} · ${option.label}`;
    }
  }

  return (
    <div className="max-w-full min-w-0">
      <Select
        value={value}
        items={options}
        onValueChange={(id) => {
          if (id !== null) onChange(id);
        }}
      >
        <SelectLabel className="sr-only">Edition</SelectLabel>
        <SelectTrigger className="max-w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="*:whitespace-normal"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
