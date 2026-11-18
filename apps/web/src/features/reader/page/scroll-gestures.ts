import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import type {
  KeyboardEvent,
  PointerEvent,
  TouchEvent,
  WheelEvent,
} from "react";

const scrollKeys = new Set(["ArrowUp", "ArrowDown", "Home", "End", " "]);

const bookView = (target: EventTarget) =>
  target instanceof Element ? target.closest("[data-book-view]") : null;

export function scrollGestures(
  flow: ReaderSettings["flow"],
  onStart: () => void,
) {
  const isScrolled = flow === "scrolled";

  return {
    onWheel({ ctrlKey, shiftKey, deltaX, deltaY, target }: WheelEvent) {
      const horizontal = deltaX !== 0 || (shiftKey && deltaY !== 0);

      if (!ctrlKey && (isScrolled || horizontal) && bookView(target)) onStart();
    },
    onTouchMove({ touches, target }: TouchEvent) {
      if (touches.length === 1 && bookView(target)) onStart();
    },
    onKeyDown({ key, shiftKey, target }: KeyboardEvent) {
      if (
        isScrolled &&
        scrollKeys.has(key) &&
        (!shiftKey || key === " ") &&
        bookView(target)
      )
        onStart();
    },
    onPointerDown({ target, nativeEvent }: PointerEvent) {
      const view = bookView(target);

      if (
        isScrolled &&
        view === target &&
        nativeEvent.offsetX >= view.clientWidth
      )
        onStart();
    },
  };
}
