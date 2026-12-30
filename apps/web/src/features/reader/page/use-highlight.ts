import type { TextRange } from "@fabula/contracts/reader/text";
import { type RefObject, useLayoutEffect } from "react";
import { staticRange } from "./text-map";

const name = "passage";

export function useHighlight(
  section: RefObject<Element | null>,
  passage: TextRange | null,
) {
  useLayoutEffect(() => {
    const range =
      section.current && passage && staticRange(section.current, passage);

    if (!range) return;

    CSS.highlights.set(name, new Highlight(range));

    return () => {
      CSS.highlights.delete(name);
    };
  }, [section, passage]);
}
