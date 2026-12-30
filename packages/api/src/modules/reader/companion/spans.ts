import type { Question } from "@fabula/contracts/reader/companion";
import type { Outline } from "@fabula/contracts/reader/outline";
import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";

export interface Span {
  from: TextPoint;
  to: TextPoint;
}

const beginning: TextPoint = { section: 0, offset: 0 };

export const wholeBook = ({ sections }: Outline): Span => ({
  from: beginning,
  to: { section: sections.length, offset: 0 },
});

export const readSoFar = ({ start }: Outline, readTo: TextPoint): Span => ({
  from:
    comparePoints(readTo, start) < 0
      ? { section: readTo.section, offset: 0 }
      : start,
  to: readTo,
});

export function selectedSpan({ selection }: Question): Span {
  if (!selection) return { from: beginning, to: beginning };

  const { section, start, end } = selection;

  return { from: { section, offset: start }, to: { section, offset: end } };
}

const later = (a: TextPoint, b: TextPoint) => (comparePoints(a, b) > 0 ? a : b);
const earlier = (a: TextPoint, b: TextPoint) =>
  comparePoints(a, b) < 0 ? a : b;

export const commonSpan = (a: Span, b: Span): Span => ({
  from: later(a.from, b.from),
  to: earlier(a.to, b.to),
});

export const around = ({ from, to }: Span, characters: number): Span => ({
  from: { ...from, offset: Math.max(0, from.offset - characters) },
  to: { ...to, offset: to.offset + characters },
});
