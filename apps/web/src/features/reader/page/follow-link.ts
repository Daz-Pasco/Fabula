import type { TextPoint } from "@fabula/contracts/reader/text";
import type { MouseEvent } from "react";
import { sectionTextIn } from "./find-section";
import { wordElementAt } from "./text-map";

export function followLink(
  event: MouseEvent,
  onFollow: (place: TextPoint) => void,
) {
  const link =
    event.target instanceof Element ? event.target.closest("a") : null;

  if (!link?.dataset.section) return;

  event.preventDefault();
  onFollow({
    section: Number(link.dataset.section),
    offset: Number(link.dataset.offset),
  });
}

export function focusDestination(book: HTMLElement, place: TextPoint) {
  const active = document.activeElement;

  if (active !== document.body && !book.contains(active)) return;

  const section = sectionTextIn(book, place.section);
  const word = section && wordElementAt(section, place.offset);
  const target = word?.closest("a[href]") ?? word;

  if (!(target instanceof HTMLElement)) {
    book.focus({ preventScroll: true });
    return;
  }

  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) {
    target.tabIndex = -1;
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), {
      once: true,
    });
  }

  target.focus({ preventScroll: true });
}
