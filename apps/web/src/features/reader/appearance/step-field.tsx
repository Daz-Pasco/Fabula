import { Button } from "@fabula/ui/primitives/button";
import { FieldLegend, FieldSet } from "@fabula/ui/primitives/field";
import { Minus, Plus } from "lucide-react";

const round = (value: number) => Math.round(value * 10) / 10;

export function StepField({
  label,
  shown,
  value,
  limits: { min, max },
  step,
  onChange,
}: {
  label: string;
  shown: string;
  value: number;
  limits: { min: number; max: number };
  step: number;
  onChange: (value: number) => void;
}) {
  const name = label.toLowerCase();

  return (
    <FieldSet className="relative flex-row items-center justify-end gap-1">
      <FieldLegend className="absolute inset-y-0 left-0 mb-0 flex items-center">
        {label}
      </FieldLegend>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Decrease ${name}`}
        disabled={value <= min}
        focusableWhenDisabled
        onClick={() => onChange(Math.max(min, round(value - step)))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <span
        aria-live="polite"
        className="w-9 text-center text-sm text-muted-foreground tabular-nums"
      >
        {shown}
      </span>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Increase ${name}`}
        disabled={value >= max}
        focusableWhenDisabled
        onClick={() => onChange(Math.min(max, round(value + step)))}
      >
        <Plus aria-hidden="true" />
      </Button>
    </FieldSet>
  );
}
