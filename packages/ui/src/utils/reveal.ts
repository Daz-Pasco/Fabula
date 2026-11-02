import { flushSync } from "react-dom";

export function reveal(source: EventTarget | null, apply: () => void) {
  if (!document.startViewTransition || !(source instanceof Element)) {
    apply();
    return;
  }

  const { style, clientWidth, clientHeight } = document.documentElement;
  const box = source.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const farthestCorner = Math.hypot(
    Math.max(x, clientWidth - x),
    Math.max(y, clientHeight - y),
  );

  style.setProperty("--reveal-x", `${x}px`);
  style.setProperty("--reveal-y", `${y}px`);
  style.setProperty("--reveal-radius", `${farthestCorner}px`);
  document.startViewTransition({
    update: () => flushSync(apply),
    types: ["reveal"],
  });
}
