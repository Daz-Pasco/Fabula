import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";
import { type RefObject, useRef } from "react";
import { isInNotesOrCredits, movingEnd, visibleEnd } from "../page/visible-end";

export function useReadTo(
  book: RefObject<HTMLElement | null>,
  start: TextPoint,
) {
  const limit = useRef(start);
  const notBeforeStart = (end: TextPoint) =>
    comparePoints(end, start) > 0 ? end : start;
  const isSameIntroduction = ({ section }: TextPoint) =>
    section === limit.current.section &&
    comparePoints(limit.current, start) < 0;

  return {
    readTo: () => {
      const end = book.current && movingEnd(book.current);

      if (!end || comparePoints(end, limit.current) >= 0) return limit.current;

      return isSameIntroduction(end) ? end : notBeforeStart(end);
    },
    show: (place: TextPoint) => {
      if (!book.current) return;

      const end = visibleEnd(book.current, place);
      const left =
        comparePoints(end, start) < 0 && !isSameIntroduction(place)
          ? { section: place.section, offset: 0 }
          : limit.current;

      if (!isInNotesOrCredits(book.current, place, left)) {
        limit.current = end;
      } else if (comparePoints(limit.current, end) > 0) {
        limit.current = notBeforeStart(end);
      }
    },
  };
}
