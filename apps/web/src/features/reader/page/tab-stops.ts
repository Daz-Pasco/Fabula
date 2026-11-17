import { pageOfBox } from "./page-geometry";

export function keepTabOnPage(
  sections: ReadonlyMap<number, Element>,
  section: number,
  pageWidth: number,
  page: number,
) {
  const stops = [...sections].flatMap(([index, element]) =>
    [...element.querySelectorAll("a[href], table")].map((stop) => {
      const box = index === section && stop.getClientRects()[0];

      return {
        stop,
        isInSight: box && pageOfBox(element, pageWidth, box) === page,
      };
    }),
  );

  const active = document.activeElement;
  for (const [index, element] of sections) {
    if (!active || !element.contains(active)) continue;

    const inSight =
      index === section &&
      [...active.getClientRects()].some(
        (box) => pageOfBox(element, pageWidth, box) === page,
      );

    if (!inSight) active.closest("main")?.focus({ preventScroll: true });
  }

  for (const { stop, isInSight } of stops) {
    if (isInSight) stop.removeAttribute("tabindex");
    else stop.setAttribute("tabindex", "-1");
  }
}
