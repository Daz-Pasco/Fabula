import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";

export function ChoiceControl<Value extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: Value;
  options: readonly Value[];
  labels: Record<Value, string>;
  onChange: (value: Value) => void;
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
      className="max-sm:flex"
    >
      <SegmentedControlIndicator />
      {options.map((option) => (
        <SegmentedControlItem
          key={option}
          value={option}
          className="max-sm:flex-1 max-sm:px-1.5"
        >
          {labels[option]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
