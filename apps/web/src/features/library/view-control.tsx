import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";
import { Grid2X2, List } from "lucide-react";
import type { LibrarySearch } from "./library-search";

export function ViewControl({
  value,
  onChange,
}: {
  value: LibrarySearch["view"];
  onChange: (view: LibrarySearch["view"]) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Library view"
      value={value}
      onValueChange={(view) => {
        if (view !== null) onChange(view);
      }}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="grid" aria-label="Grid">
        <Grid2X2 aria-hidden="true" />
      </SegmentedControlItem>
      <SegmentedControlItem value="table" aria-label="Table">
        <List aria-hidden="true" />
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
