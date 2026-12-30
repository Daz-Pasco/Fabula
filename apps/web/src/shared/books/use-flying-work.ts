import { useMatchRoute } from "@tanstack/react-router";
import { useState } from "react";

export function useFlyingWork() {
  const matchRoute = useMatchRoute();
  const opening = matchRoute({ to: "/works/$workId", pending: true });
  const [left] = useState(() =>
    matchRoute({ to: "/works/$workId", pending: false }),
  );
  const flying = opening || left;

  return flying ? flying.workId : undefined;
}
