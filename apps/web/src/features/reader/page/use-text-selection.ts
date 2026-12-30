import type { TextRange } from "@fabula/contracts/reader/text";
import {
  createTextSelectionController,
  type SelectedText,
} from "@fabula/ui/primitives/text-selection";
import { useState } from "react";
import { sectionTextAround } from "./find-section";
import { boxAt, offsetOf } from "./text-map";

export interface Passage extends Omit<SelectedText, "range"> {
  range: TextRange;
}

function toPassage({ range, ...selected }: SelectedText): Passage | null {
  const section = sectionTextAround(range.startContainer);

  if (!section) return null;

  const content = section.text.textContent;
  const start = offsetOf(section.text, range.startContainer, range.startOffset);
  const isWhole = section.text.contains(range.endContainer);
  const end = isWhole
    ? offsetOf(section.text, range.endContainer, range.endOffset)
    : content.length;
  const words = content.slice(start, end);

  if (!words.trim()) return null;

  const passage = {
    section: section.index,
    start: end - words.trimStart().length,
    end: start + words.trimEnd().length,
  };

  if (isWhole) return { range: passage, ...selected };

  return {
    range: passage,
    text: words.trim(),
    lines: {
      getBoundingClientRect: () =>
        boxAt(section.text, passage.end - 1) ??
        section.text.getBoundingClientRect(),
    },
  };
}

export function useTextSelection() {
  const [controller] = useState(createTextSelectionController);
  const [passage, setPassage] = useState<Passage | null>(null);

  return {
    passage,
    controller,
    select: (selected: SelectedText | null) =>
      setPassage(selected && toPassage(selected)),
    keepWithin: (section: number) =>
      setPassage((current) =>
        current?.range.section === section ? current : null,
      ),
  };
}
