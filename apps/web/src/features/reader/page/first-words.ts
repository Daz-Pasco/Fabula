import type { TextRange } from "@fabula/contracts/reader/text";
import { sectionTextIn, viewAround } from "./find-section";
import { firstCharacter } from "./text-map";

const length = 120;

export function firstWords(book: Element, section: number): TextRange | null {
  const element = sectionTextIn(book, section);
  const view = element && viewAround(element);

  if (!view || !element.textContent) return null;

  const { left, top } = view.getBoundingClientRect();
  const visible = firstCharacter(
    element,
    (box) => box.right > left && box.top >= top,
  );
  const text = element.textContent.trimEnd();
  const from =
    visible < text.length ? visible : Math.max(text.length - length, 0);
  const words = text.slice(from, from + length);
  const start = from + words.length - words.trimStart().length;
  const end =
    from + length < text.length
      ? from + words.replace(/(?<=\S)\s\S*$/, "").length
      : text.length;

  return start < end
    ? { section, start, end }
    : { section, start: 0, end: element.textContent.length };
}
