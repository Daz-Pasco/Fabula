import { useLayoutEffect, useRef } from "react";

export function useSteadyView(oldest: string | undefined) {
  const viewport = useRef<HTMLDivElement>(null);
  const distanceFromEnd = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!oldest || !element || distanceFromEnd.current === null) return;

    element.scrollTop = element.scrollHeight - distanceFromEnd.current;
    distanceFromEnd.current = null;
  }, [oldest]);

  function remember() {
    const element = viewport.current;
    if (!element) return;

    distanceFromEnd.current = element.scrollHeight - element.scrollTop;
  }

  return { viewport, remember };
}
