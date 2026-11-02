export function arriveFrom(source: Element, target: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();

  target.animate(
    {
      transformOrigin: ["0 0", "0 0"],
      transform: [
        `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})`,
        "none",
      ],
    },
    { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}
