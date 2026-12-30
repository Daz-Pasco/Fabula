import { definePrimitive } from "@ui-sdk/core";
import type { PagerDirection } from "./pager";

interface PageEdgesOptions {
  onTurn?: (direction: PagerDirection) => void;
}

const edge = 0.16;

export const pageEdges = definePrimitive({
  name: "page-edges",
  options: { onTurn: "callback" },
  state: (_options: PageEdgesOptions) => ({}),
  api: (context) => ({
    internal: {
      press({ target, clientX }: MouseEvent, element: Element) {
        if (target instanceof Element && target.closest("a")) return;
        if (!element.ownerDocument.getSelection()?.isCollapsed) return;

        const { left, width } = element.getBoundingClientRect();
        const side = (clientX - left) / width;

        if (side <= edge) context.options().onTurn?.(-1);
        else if (side >= 1 - edge) context.options().onTurn?.(1);
      },
    },
  }),
  slots: (slot) => ({
    root: slot({
      on: {
        click: (event, { api, el }) => {
          if (el) api.internal.press(event, el);
        },
      },
    }),
  }),
});
