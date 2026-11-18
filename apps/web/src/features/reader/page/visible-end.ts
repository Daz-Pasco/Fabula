import type { TextPoint } from "@fabula/contracts/reader/text";
import { sectionTextAround, sectionTextIn, viewAround } from "./find-section";
import { extras } from "./notes";
import { firstOffsetOn } from "./page-geometry";
import { firstCharacter, hasWordsOutside, wordElementAt } from "./text-map";

export function visibleEnd(book: Element, place: TextPoint): TextPoint {
  const section = sectionTextIn(book, place.section);
  const view = section && viewAround(section);

  if (!view) return place;

  const { left, right, bottom } = view.getBoundingClientRect();

  return {
    section: place.section,
    offset: firstCharacter(
      section,
      (box) =>
        box.left >= right ||
        (box.right > left && box.top + box.height / 2 >= bottom),
    ),
  };
}

export function movingEnd(book: Element) {
  const sections = [...book.querySelectorAll("[data-section-text]")];

  for (const section of sections.reverse()) {
    const index = sectionTextAround(section)?.index;
    const view = viewAround(section);
    const pages = section.closest(".paged-section");

    if (index === undefined || !view) continue;
    if (!pages) return visibleEnd(book, { section: index, offset: 0 });

    const { left, width } = view.getBoundingClientRect();
    const pageWidth = Math.floor(width);
    const page = Math.floor(
      (left - pages.getBoundingClientRect().left + 1) / pageWidth,
    );

    if (page >= 0) {
      return {
        section: index,
        offset: firstOffsetOn(pages, pageWidth, page + 1),
      };
    }
  }
}

export function isInNotesOrCredits(
  book: Element,
  place: TextPoint,
  left: TextPoint,
) {
  const section = sectionTextIn(book, place.section);

  if (!section) return false;

  const start = place.offset;
  const element =
    wordElementAt(section, start) ?? section.querySelector(extras);

  if (!element?.closest(extras)) return false;

  const hasSkipped =
    left.section < place.section ||
    (left.section === place.section &&
      hasWordsOutside(section, extras, left.offset, start));

  return (
    hasSkipped ||
    !hasWordsOutside(section, extras, start, visibleEnd(book, place).offset)
  );
}
