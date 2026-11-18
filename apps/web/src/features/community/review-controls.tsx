import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import type { ReviewSelection } from "./community-queries";

const audiences = [
  { value: "all", label: "All" },
  { value: "friends", label: "Friends" },
] as const;

const orders: { value: ReviewSelection["sort"]; label: string }[] = [
  { value: "relevant", label: "Closest to you" },
  { value: "recent", label: "Most recent" },
];

export function ReviewControls({
  value: { audience, sort },
  onChange,
}: {
  value: ReviewSelection;
  onChange: (
    patch: Partial<Pick<ReviewSelection, "audience" | "sort">>,
  ) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <SegmentedControl<ReviewSelection["audience"]>
        aria-label="Whose reviews"
        value={audience}
        onValueChange={(next) => {
          if (next) onChange({ audience: next });
        }}
      >
        <SegmentedControlIndicator />
        {audiences.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <Select
        value={sort}
        items={orders}
        onValueChange={(next) => {
          if (next !== null) onChange({ sort: next });
        }}
      >
        <SelectTrigger aria-label="Sort reviews" variant="ghost">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {orders.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
