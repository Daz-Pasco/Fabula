import { useEffect, useState } from "react";
import { PixelGrid } from "./pixel-grid";
import { Shimmer } from "./shimmer";

function useElapsedSeconds() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const interval = setInterval(
      () => setSeconds((performance.now() - startedAt) / 1000),
      100,
    );
    return () => clearInterval(interval);
  }, []);

  return seconds;
}

function formatElapsed(seconds: number) {
  return seconds < 60
    ? `${seconds.toFixed(1)}s`
    : `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(1)}s`;
}

export function DriveLoader({ label }: { label: string }) {
  const seconds = useElapsedSeconds();

  return (
    <div role="status" className="inline-flex w-fit items-center gap-2.5">
      <PixelGrid />
      <Shimmer className="text-label">{label}</Shimmer>
      <span aria-hidden className="text-xs text-muted-foreground tabular-nums">
        {formatElapsed(seconds)}
      </span>
    </div>
  );
}
