import { useEffect, useState } from "react";

export function useHasPassed(moment: string) {
  const [now, setNow] = useState(Date.now);
  const remaining = Date.parse(moment) - now;

  useEffect(() => {
    if (remaining <= 0) return;

    const timer = setTimeout(() => setNow(Date.now()), remaining);
    return () => clearTimeout(timer);
  }, [remaining]);

  return remaining <= 0;
}
