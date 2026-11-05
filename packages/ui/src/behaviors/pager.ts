import { definePrimitive } from "@ui-sdk/core";

export type PagerDirection = 1 | -1;

interface PagerSize {
  width: number;
  height: number;
}

export interface PagerController {
  turn: (direction: PagerDirection) => void;
  jumpTo: (position: number) => void;
  shiftBy: (distance: number) => void;
}

interface PagerOptions {
  orientation?: "horizontal" | "vertical";
  overlap?: number;
  onSizeChange?: (size: PagerSize) => void;
  onRest?: (position: number) => void;
  onTurnPastEnd?: (direction: PagerDirection) => void;
  onReflow?: () => void;
  controller?: PagerController;
}

const pause = 120;

function sizeOf(element: Element): PagerSize {
  const { width, height } = element.getBoundingClientRect();

  return { width: Math.floor(width), height: Math.floor(height) };
}

export const pager = definePrimitive({
  name: "pager",
  options: {
    orientation: "string",
    overlap: "number",
    onSizeChange: "callback",
    onRest: "callback",
    onTurnPastEnd: "callback",
    onReflow: "callback",
    controller: "value",
  },
  state: (_options: PagerOptions) => ({}),
  api: (context) => {
    let position = 0;
    let target: number | null = null;
    let departure = 0;
    let released = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let size: PagerSize = { width: 0, height: 0 };

    context.onDestroy(() => clearTimeout(timer));

    const isVertical = () => context.options().orientation === "vertical";

    function scrollTo(next: number, behavior: ScrollBehavior) {
      if (behavior === "instant") position = next;

      context
        .element("root")
        ?.scrollTo({ [isVertical() ? "top" : "left"]: next, behavior });
    }

    function measure() {
      const element = context.element("root");

      if (!element) return null;

      const size = sizeOf(element);

      return isVertical()
        ? { page: size.height, end: element.scrollHeight - size.height }
        : { page: size.width, end: element.scrollWidth - size.width };
    }

    function rest() {
      const { width } = size;

      if (
        target !== null &&
        position === departure &&
        Math.abs(target - position) > 1
      ) {
        waitForRest();
        return;
      }

      if (
        !isVertical() &&
        Math.abs(position - Math.round(position / width) * width) > 1
      ) {
        return;
      }

      arrive();
    }

    function arrive() {
      clearTimeout(timer);
      timer = undefined;
      target = null;
      released = false;
      context.options().onRest?.(position);
    }

    function waitForRest() {
      clearTimeout(timer);
      timer = setTimeout(rest, pause);
    }

    function conclude() {
      if (timer === undefined) return;

      if (target === null && released && !isVertical() && size.width) {
        target = Math.round(position / size.width) * size.width;
      }

      if (target === null) {
        rest();
      } else {
        scrollTo(target, "instant");
        arrive();
      }
    }

    function turn(direction: PagerDirection) {
      const measured = measure();

      if (!measured) return;

      const { page, end } = measured;
      const from =
        target ??
        (isVertical() ? position : Math.round(position / page) * page);

      if (direction === 1 ? from >= end - 1 : from <= 0) {
        conclude();
        context.options().onTurnPastEnd?.(direction);
        return;
      }

      const step = page - (context.options().overlap ?? 0);

      target = Math.min(Math.max(from + direction * step, 0), end);
      departure = position;
      waitForRest();
      scrollTo(target, "auto");
    }

    return {
      turn,
      jumpTo(next: number) {
        const element = context.element("root");

        if (!element) return;

        target = null;
        element.style.scrollSnapType = "none";
        scrollTo(next === 0 ? 1 : next - 1, "instant");
        scrollTo(next, "instant");
        element.style.scrollSnapType = "";
      },
      shiftBy(distance: number) {
        scrollTo(position + distance, "instant");

        if (target === null) return;

        target += distance;
        departure = position;
        scrollTo(target, "auto");
      },
      internal: {
        touch(releasedByAll: boolean) {
          released = releasedByAll && timer !== undefined;
        },
        follow({ scrollLeft, scrollTop }: Element) {
          position = isVertical() ? scrollTop : scrollLeft;
          waitForRest();
        },
        resize(element: Element) {
          const next = sizeOf(element);

          if (timer !== undefined && next.width === size.width) {
            if (target !== null) scrollTo(target, "instant");
            arrive();
          }

          size = next;
          context.options().onSizeChange?.(next);
        },
        conclude,
        reflow: () => context.options().onReflow?.(),
      },
    };
  },
  agent: { actions: ["turn"] },
  slots: (slot) => ({
    root: slot({
      on: {
        touchstart: (_event, { api }) => api.internal.touch(false),
        touchend: (event, { api }) =>
          api.internal.touch(event.touches.length === 0),
        scroll: (_event, { api, el }) => {
          if (el) api.internal.follow(el);
        },
      },
      bind: (el, { api }) => {
        const { conclude, reflow } = api.internal;
        const { ownerDocument: page } = el;
        const resize = () => api.internal.resize(el);
        const observer = new ResizeObserver(resize);
        const listening = new AbortController();
        const { signal } = listening;
        const early = { signal, capture: true };

        resize();
        observer.observe(el);
        page.defaultView?.addEventListener("pagehide", conclude, early);
        page.defaultView?.addEventListener(
          "visibilitychange",
          () => {
            if (page.hidden) conclude();
          },
          early,
        );
        page.fonts.addEventListener("loadingdone", reflow, { signal });
        el.addEventListener("load", reflow, early);
        el.addEventListener("error", reflow, early);

        return () => {
          conclude();
          listening.abort();
          observer.disconnect();
        };
      },
    }),
  }),
});
