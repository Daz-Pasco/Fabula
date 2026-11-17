import { boxAt, elementAt } from "./text-map";

function distance(start: number, end: number, from: number, to: number) {
  return start < from || end > to ? (start + end - from - to) / 2 : 0;
}

export function reveal(section: Element, offset: number) {
  const table = elementAt(section, offset)?.closest("table");
  const box = table && boxAt(section, offset);

  if (!box) return;

  const frame = table.getBoundingClientRect();

  table.scrollBy({
    left: distance(box.left, box.right, frame.left, frame.right),
    top: distance(box.top, box.bottom, frame.top, frame.bottom),
    behavior: "instant",
  });
}
