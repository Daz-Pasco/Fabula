import type { TextPoint } from "@fabula/contracts/reader/text";
import { Pager } from "@fabula/ui/primitives/pager";
import { useLayoutEffect, useRef, useState } from "react";
import type { BookViewProps } from "./book-view";
import { followLink } from "./follow-link";
import { startOfNotes } from "./notes";
import { reveal } from "./reveal";
import { SectionText } from "./section-text";
import { boxAt, firstCharacter } from "./text-map";

const margin = 24;

interface Shown {
  layout: string;
  place: TextPoint;
  top: number;
  height: number;
}

function roomFor(top: number, view: Element, text: HTMLElement) {
  return Math.max(0, Math.ceil(top + view.clientHeight - text.offsetHeight));
}

export function ScrolledView({
  pager,
  sections,
  place,
  highlight,
  typography,
  onMove,
  onShow,
  onFollow,
  onLeave,
}: BookViewProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [reflows, setReflows] = useState(0);
  const layout = `${width}×${height} ${typography} ${reflows}`;
  const aligned = useRef<Shown | null>(null);
  const reached = useRef<Shown | null>(null);
  const content = sections.find(({ index }) => index === place.section);

  useLayoutEffect(() => {
    const view = scroller.current;

    if (!view || !text.current || !room.current || !width) return;

    const known = [aligned.current, reached.current].find(
      (last) => last?.layout === layout && last.place === place,
    );

    if (known) {
      aligned.current = known;
      return;
    }

    reveal(text.current, place.offset);

    const box = boxAt(text.current, place.offset);
    const notes = box && startOfNotes(text.current, place.offset);
    const start = view.getBoundingClientRect().top - view.scrollTop;
    const top = notes
      ? Math.ceil(notes.getBoundingClientRect().top - start)
      : 0;

    room.current.style.height = `${top && roomFor(top, view, text.current)}px`;
    pager.jumpTo(
      place.offset === 0
        ? 0
        : box
          ? Math.max(box.top - start - margin, top)
          : view.scrollHeight,
    );
    aligned.current = {
      layout,
      place,
      top: view.scrollTop,
      height: text.current.offsetHeight,
    };
    onShow(place);
  });

  function followReflow() {
    if (
      aligned.current &&
      aligned.current.height !== text.current?.offsetHeight
    ) {
      setReflows((times) => times + 1);
    }
  }

  function settle() {
    if (!scroller.current || !text.current || !room.current) return;

    const { scrollTop: top, scrollHeight, clientHeight } = scroller.current;

    room.current.style.height = `${Math.min(
      room.current.offsetHeight,
      roomFor(top, scroller.current, text.current),
    )}px`;

    if (aligned.current?.place === place && aligned.current.top === top) return;

    const start = scroller.current.getBoundingClientRect().top + margin;
    const offset = firstCharacter(
      text.current,
      (box) => box.bottom > start + 1,
    );
    const line = boxAt(text.current, offset);
    const current = boxAt(text.current, place.offset);

    const isOnSameLine = line && current && current.top === line.top;
    const isAtEnd = top + clientHeight >= scrollHeight - 1;

    if (isOnSameLine || (isAtEnd && current && current.bottom > start + 1)) {
      if (aligned.current?.place === place) aligned.current.top = top;
      onShow(place);
      return;
    }

    const next = { section: place.section, offset };

    reached.current = {
      layout,
      place: next,
      top,
      height: text.current.offsetHeight,
    };
    onMove(next);
    onShow(next);
  }

  return (
    <Pager
      ref={scroller}
      controller={pager}
      orientation="vertical"
      overlap={margin * 2}
      onSizeChange={setSize}
      onRest={settle}
      onReflow={followReflow}
      onClick={(event) => followLink(event, onFollow)}
      onTurnPastEnd={(direction) => onLeave(place.section, direction)}
      data-scroll-restoration-id="book"
      data-book-view=""
      role="region"
      aria-label="Book text"
      tabIndex={0}
      className="@container-size size-full overflow-y-auto overscroll-y-contain scroll-smooth outline-none focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-inset"
    >
      <div
        ref={text}
        key={place.section}
        className="mx-auto max-w-[43rem] p-6 pb-10"
      >
        {content ? (
          <SectionText index={content.index} highlight={highlight}>
            {content.content}
          </SectionText>
        ) : null}
      </div>
      <div ref={room} />
    </Pager>
  );
}
