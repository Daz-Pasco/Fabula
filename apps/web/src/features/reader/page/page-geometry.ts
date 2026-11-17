import { notesStart } from "./notes";
import { boxAt, firstCharacter } from "./text-map";

export function countPages(section: Element, pageWidth: number) {
  return Math.max(1, Math.ceil(section.scrollWidth / pageWidth));
}

export function pageOfBox(section: Element, pageWidth: number, box: DOMRect) {
  const { left } = section.getBoundingClientRect();

  return Math.max(0, Math.floor((box.left - left + 1) / pageWidth));
}

export function alignNotes(sections: Iterable<Element>, width: number) {
  for (const section of sections) {
    for (const notes of section.querySelectorAll(notesStart)) {
      const start = notes.getClientRects()[0];
      if (!start) continue;
      const column = pageOfBox(section, width / 2, start);
      notes.toggleAttribute("data-blank-column", column % 2 === 1);
    }
  }
}

export function pageOf(section: Element, pageWidth: number, offset: number) {
  const box = boxAt(section, offset);

  return box
    ? pageOfBox(section, pageWidth, box)
    : countPages(section, pageWidth) - 1;
}

export function firstOffsetOn(
  section: Element,
  pageWidth: number,
  page: number,
) {
  return firstCharacter(
    section,
    (box) => pageOfBox(section, pageWidth, box) >= page,
  );
}
