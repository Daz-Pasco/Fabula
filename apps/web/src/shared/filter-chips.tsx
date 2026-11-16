import { Chip, ChipGroup } from "@fabula/ui/primitives/chip-group";
import { DragScroll } from "@fabula/ui/primitives/drag-scroll";
import { type Ref, useLayoutEffect, useRef } from "react";

export function FilterChips<Value extends string>({
  label,
  value,
  options,
  firstRef,
  onChange,
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  firstRef?: Ref<HTMLButtonElement>;
  onChange: (value: Value) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLButtonElement>(null);
  const position = options.findIndex((option) => option.value === value);

  function chipRef(index: number) {
    if (index === 0) return firstRef;
    return index === position ? selected : undefined;
  }

  useLayoutEffect(() => {
    const strip = row.current;
    if (!strip) return;
    if (position === 0) {
      strip.scrollTo({ left: 0 });
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const chip = selected.current;
      if (!entry || !chip) return;
      const space = entry.contentRect.width - chip.offsetWidth;
      strip.scrollTo({ left: chip.offsetLeft - Math.max(0, space / 2) });
    });
    observer.observe(strip);
    return () => observer.disconnect();
  }, [position]);

  return (
    <DragScroll
      ref={row}
      className="-m-1 flex-1 p-1 pr-8 mask-r-from-[calc(100%-2rem)]"
    >
      <ChipGroup
        aria-label={label}
        value={value}
        onValueChange={(chosen) => {
          if (chosen !== null) onChange(chosen);
        }}
      >
        {options.map((option, index) => (
          <Chip
            key={option.value}
            ref={chipRef(index)}
            value={option.value}
            variant="ghost"
          >
            {option.label}
          </Chip>
        ))}
      </ChipGroup>
    </DragScroll>
  );
}
