import { useState } from "react";
import { cn } from "../utils/cn";

export function RollingNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const digits = [...String(value)]
    .toReversed()
    .map((digit, power) => ({ place: 10 ** power, digit: Number(digit) }));
  const [firstLength] = useState(digits.length);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span
        aria-hidden="true"
        className="inline-flex h-lh flex-row-reverse overflow-clip align-bottom select-none"
      >
        {digits.map(({ place, digit }) => (
          <span
            key={place}
            className={cn(
              "digit-wheel h-max w-[1ch] transition-[translate,width,opacity] duration-600 ease-glide",
              place >= 10 ** firstLength && "starting:w-0 starting:opacity-0",
            )}
            style={{ translate: `0 ${digit * -10}%` }}
          />
        ))}
      </span>
    </span>
  );
}
