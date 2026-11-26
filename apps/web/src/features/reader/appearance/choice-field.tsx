import { Field, FieldLabel } from "@fabula/ui/primitives/field";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";
import type { ReactNode } from "react";

export function ChoiceField<Choice extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: { value: Choice; label: ReactNode }[];
  value: Choice;
  onChange: (choice: Choice) => void;
}) {
  return (
    <Field className="gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <SegmentedControl
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SegmentedControlIndicator />
        {choices.map((choice) => (
          <SegmentedControlItem
            key={choice.value}
            value={choice.value}
            className="flex-1 px-1.5"
          >
            {choice.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </Field>
  );
}
