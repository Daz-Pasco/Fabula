import {
  type ReaderSettings,
  readerThemes,
} from "@fabula/contracts/reader/settings";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";
import { usePalette } from "./use-palette";

const labels: Record<ReaderSettings["theme"], string> = {
  system: "Auto",
  light: "Light",
  sepia: "Sepia",
  dark: "Dark",
};

export function ThemeField({
  value,
  onChange,
}: {
  value: ReaderSettings["theme"];
  onChange: (theme: ReaderSettings["theme"]) => void;
}) {
  const paletteOf = usePalette();

  return (
    <SegmentedControl
      aria-label="Theme"
      value={value}
      onValueChange={(theme) => {
        if (theme) onChange(theme);
      }}
      className="grid grid-cols-4 gap-2 border-0 bg-transparent p-0"
    >
      {readerThemes.map((theme) => (
        <SegmentedControlItem
          key={theme}
          value={theme}
          {...paletteOf(theme)}
          className="h-16 flex-col gap-0.5 rounded-lg bg-background px-1 text-xs text-foreground ring-1 ring-input hover:text-foreground focus-visible:ring-3 focus-visible:ring-focus data-checked:text-foreground data-checked:ring-2 data-checked:ring-ring not-group-has-data-visible/segmented:data-checked:bg-background"
        >
          <span aria-hidden="true" className="font-serif text-lg leading-tight">
            Aa
          </span>
          {labels[theme]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
