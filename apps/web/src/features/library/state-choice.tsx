import type { LibraryEntry } from "@fabula/contracts/library";
import { Chip, ChipGroup } from "@fabula/ui/primitives/chip-group";
import { readingStateOptions } from "./reading-state";

export function StateChoice({
  value,
  disabled,
  onChange,
}: {
  value: LibraryEntry["state"];
  disabled: boolean;
  onChange: (state: LibraryEntry["state"]) => void;
}) {
  return (
    <ChipGroup
      className="flex-wrap"
      value={value}
      disabled={disabled}
      onValueChange={(state) => {
        if (state !== null) onChange(state);
      }}
    >
      {readingStateOptions.map((option) => (
        <Chip key={option.value} value={option.value}>
          {option.label}
        </Chip>
      ))}
    </ChipGroup>
  );
}
