import { definePrimitive } from "@ui-sdk/core";

export interface SelectedText {
  range: StaticRange;
  text: string;
  lines: { getBoundingClientRect: () => DOMRect };
}

export interface TextSelectionController {
  clear: () => void;
}

interface TextSelectionOptions {
  onSelect?: (selected: SelectedText | null) => void;
  controller?: TextSelectionController;
}

const pause = 250;

function lastLines(range: Range) {
  return {
    getBoundingClientRect() {
      const rects = [...range.getClientRects()].filter(
        ({ width }) => width > 0,
      );
      const last = rects.pop();

      if (!last) return range.getBoundingClientRect();

      let { left, top, right, bottom } = last;

      for (const rect of rects.reverse()) {
        if (rect.top > top + rect.height / 2) break;

        left = Math.min(left, rect.left);
        top = Math.min(top, rect.top);
        right = Math.max(right, rect.right);
        bottom = Math.max(bottom, rect.bottom);
      }

      return new DOMRect(left, top, right - left, bottom - top);
    },
  };
}

function selectedIn(element: Element): SelectedText | null {
  const selection = element.ownerDocument.getSelection();

  if (!selection || selection.isCollapsed) return null;

  const range = selection.getRangeAt(0);

  if (!element.contains(range.commonAncestorContainer)) return null;

  return {
    range: new StaticRange(range),
    text: selection.toString().trim(),
    lines: lastLines(range.cloneRange()),
  };
}

export const textSelection = definePrimitive({
  name: "text-selection",
  options: {
    onSelect: "callback",
    controller: "value",
  },
  state: (_options: TextSelectionOptions) => ({}),
  api: (context) => {
    let isSelected = false;
    let isDragging = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    context.onDestroy(() => clearTimeout(timer));

    function report(selected: SelectedText | null) {
      clearTimeout(timer);

      if (!selected && !isSelected) return;

      isSelected = selected !== null;
      context.options().onSelect?.(selected);
    }

    function read() {
      const element = context.element("root");

      if (!element || isDragging) return;

      const { activeElement, body } = element.ownerDocument;
      const holder =
        element.ownerDocument.getSelection()?.anchorNode ??
        (activeElement === body ? null : activeElement);

      if (holder && !element.contains(holder)) return;

      report(selectedIn(element));
    }

    function waitForPause() {
      clearTimeout(timer);
      timer = setTimeout(read, pause);
    }

    return {
      clear() {
        context
          .element("root")
          ?.ownerDocument.getSelection()
          ?.removeAllRanges();
        report(null);
      },
      internal: {
        follow: waitForPause,
        press({ pointerType }: PointerEvent) {
          isDragging = pointerType === "mouse";
        },
        release() {
          isDragging = false;
          waitForPause();
        },
      },
    };
  },
  agent: { actions: ["clear"] },
  slots: (slot) => ({
    root: slot({
      bind: ({ ownerDocument: page }, { api }) => {
        const { follow, press, release } = api.internal;
        const listening = new AbortController();
        const { signal } = listening;

        page.addEventListener("selectionchange", follow, { signal });
        page.addEventListener("pointerdown", press, { signal });
        page.addEventListener("pointerup", release, { signal });
        page.addEventListener("pointercancel", release, { signal });

        return () => listening.abort();
      },
    }),
  }),
});
