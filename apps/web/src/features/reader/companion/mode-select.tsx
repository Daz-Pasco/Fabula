import {
  type ReadingModeName,
  readingModes,
} from "@fabula/contracts/reader/companion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";

const labels: Record<ReadingModeName, string> = {
  study: "Study",
  "spoiler-free": "Spoiler-free recap",
  passage: "Passage analysis",
  custom: "Custom profile",
};

const options = readingModes.map((value) => ({ value, label: labels[value] }));

export function ModeSelect({
  mode,
  onChange,
}: {
  mode: ReadingModeName;
  onChange: (mode: ReadingModeName) => void;
}) {
  return (
    <div className="mr-auto -ml-2 min-w-0">
      <Select
        value={mode}
        items={options}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SelectLabel className="sr-only">Mode</SelectLabel>
        <SelectTrigger variant="ghost" className="h-7 gap-1 pl-2 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="w-auto">
          {options.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
