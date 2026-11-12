import { useCallback, useSyncExternalStore } from "react";

const breakpoints = {
  md: "(min-width: 48rem)",
  spread: "(min-width: 56rem)",
  lg: "(min-width: 64rem)",
};

export function useIsDesktop(from: keyof typeof breakpoints = "md") {
  const query = breakpoints[from];
  const subscribe = useCallback(
    (notify: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);

      return () => media.removeEventListener("change", notify);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
