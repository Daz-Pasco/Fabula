import "./paged-view.css";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { PageEdges } from "@fabula/ui/primitives/page-edges";
import { Pager } from "@fabula/ui/primitives/pager";
import { useLayoutEffect, useRef, useState } from "react";
import { useIsDesktop } from "../../../shared/use-is-desktop";
import type { BookViewProps, LoadedSection } from "./book-view";
import { viewAround } from "./find-section";
import { followLink } from "./follow-link";
import { alignNotes, countPages, firstOffsetOn, pageOf } from "./page-geometry";
import { reveal } from "./reveal";
import { SectionText } from "./section-text";
import { keepTabOnPage } from "./tab-stops";

interface Pages {
  layout: string;
  sections: readonly LoadedSection[];
  counts: ReadonlyMap<number, number>;
}

interface Shown {
  place: TextPoint;
  page: number;
  textPage: number;
}

function pagesBefore({ sections, counts }: Pages, index: number) {
  return sections
    .filter((section) => section.index < index)
    .reduce((total, section) => total + (counts.get(section.index) ?? 1), 0);
}

export function PagedView({
  pager,
  onTurn,
  sections,
  place,
  highlight,
  isSpread,
  typography,
  onMove,
  onShow,
  onFollow,
  onLeave,
}: BookViewProps & { onTurn: BookViewProps["pager"]["turn"] }) {
  const elements = useRef(new Map<number, HTMLElement>());
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [reflows, setReflows] = useState(0);
  const hasSpread = useIsDesktop("spread") && isSpread;
  const layout = `${width}×${height} ${hasSpread} ${typography} ${reflows}`;
  const [pages, setPages] = useState<Pages | null>(null);
  const aligned = useRef<{ pages: Pages; shown: Shown } | null>(null);
  const reached = useRef<Shown | null>(null);

  useLayoutEffect(() => {
    if (!width) return;

    if (hasSpread) alignNotes(elements.current.values(), width);
    const counts = new Map(
      [...elements.current].map(([index, element]) => [
        index,
        countPages(element, width),
      ]),
    );

    setPages({ layout, sections, counts });
  }, [layout, sections, width, hasSpread]);

  useLayoutEffect(() => {
    const element = elements.current.get(place.section);

    if (!element || pages?.layout !== layout || pages.sections !== sections) {
      return;
    }

    const before = aligned.current;
    const first = pagesBefore(pages, place.section);
    const known =
      before?.pages.layout === layout
        ? [before.shown, reached.current].find((last) => last?.place === place)
        : undefined;

    if (before && known) {
      const shift = first - pagesBefore(before.pages, place.section);

      if (shift !== 0) pager.shiftBy(shift * width);
      if (known === before.shown && pages === before.pages) return;

      aligned.current = { pages, shown: known };
    } else {
      reveal(element, place.offset);

      const page = pageOf(element, width, place.offset);

      aligned.current = { pages, shown: { place, page, textPage: page } };
      pager.jumpTo((first + page) * width);
      onShow(place);
    }

    keepTabOnPage(
      elements.current,
      place.section,
      width,
      aligned.current.shown.page,
    );
  });

  function refreshPage(shown: Shown) {
    keepTabOnPage(elements.current, shown.place.section, width, shown.page);
    onShow(shown.place);
  }

  function followReflow() {
    const shown = aligned.current?.shown;
    const element = shown && elements.current.get(shown.place.section);

    if (!pages || !element) return;

    if (hasSpread) alignNotes(elements.current.values(), width);
    const isSame =
      pageOf(element, width, shown.place.offset) === shown.textPage &&
      [...elements.current].every(
        ([index, section]) =>
          countPages(section, width) === pages.counts.get(index),
      );

    if (!isSame) {
      setReflows((times) => times + 1);
      return;
    }

    const page = pagesBefore(pages, shown.place.section) + shown.page;
    const position = viewAround(element)?.scrollLeft ?? 0;

    if (Math.abs(position - page * width) <= 1) refreshPage(shown);
  }

  function settle(position: number) {
    if (pages?.layout !== layout) return;

    const page = Math.round(position / width);
    const section = sections.findLast(
      ({ index }) => pagesBefore(pages, index) <= page,
    );
    const element = section && elements.current.get(section.index);

    if (!section || !element) return;

    const inside = page - pagesBefore(pages, section.index);

    const shown = aligned.current?.shown;

    if (shown?.place.section === section.index && shown.page === inside) {
      refreshPage(shown);
      return;
    }

    const next = {
      section: section.index,
      offset: inside === 0 ? 0 : firstOffsetOn(element, width, inside),
    };

    reached.current = {
      place: next,
      page: inside,
      textPage: pageOf(element, width, next.offset),
    };
    onMove(next);
    onShow(next);
  }

  return (
    <PageEdges onTurn={onTurn} className="size-full">
      <Pager
        controller={pager}
        onSizeChange={setSize}
        onRest={settle}
        onReflow={followReflow}
        onClick={(event) => followLink(event, onFollow)}
        onTurnPastEnd={(direction) => {
          const end = sections.at(direction === 1 ? -1 : 0);

          if (end) onLeave(end.index, direction);
        }}
        data-scroll-restoration-id="book"
        data-book-view=""
        data-spread={hasSpread || undefined}
        className="paged-view @container-size flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth scrollbar-none"
      >
        {width > 0
          ? sections.map(({ index, content }) => {
              const count = pages?.counts.get(index) ?? 1;

              return (
                <div
                  key={index}
                  className="relative h-full flex-none contain-content"
                  style={{ width: count * width }}
                >
                  <PageStops count={count} />
                  <div
                    ref={(element) => {
                      if (!element) return;
                      elements.current.set(index, element);

                      return () => {
                        elements.current.delete(index);
                      };
                    }}
                    className="paged-section"
                    data-spread={hasSpread || undefined}
                    style={{ width, height }}
                  >
                    <SectionText index={index} highlight={highlight}>
                      {content}
                    </SectionText>
                  </div>
                </div>
              );
            })
          : null}
      </Pager>
    </PageEdges>
  );
}

function PageStops({ count }: { count: number }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 grid auto-cols-fr grid-flow-col"
    >
      {Array.from({ length: count }, (_, page) => (
        <div key={page} className="snap-start snap-always" />
      ))}
    </div>
  );
}
