import type { TextRange } from "@fabula/contracts/reader/text";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { markNotes } from "./notes";
import { useHighlight } from "./use-highlight";

export function SectionText({
  index,
  highlight,
  children,
}: {
  index: number;
  highlight: TextRange | null;
  children: ReactNode;
}) {
  const text = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (text.current) markNotes(text.current);
  }, []);
  useHighlight(text, highlight?.section === index ? highlight : null);

  return (
    <div ref={text} data-section-text={index}>
      {children}
    </div>
  );
}
