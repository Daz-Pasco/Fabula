import type { WorkSummary } from "@fabula/contracts/catalog";
import { BookVolume } from "@fabula/ui/components/book-volume";
import { cn } from "@fabula/ui/utils/cn";
import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { type CoverSize, coverImage } from "./cover-image";

export function BookCover({
  work: { id, coverUrl, title },
  flies = false,
  copy = false,
  size = "card",
  className,
  priority = false,
}: {
  work: WorkSummary;
  flies?: boolean;
  copy?: boolean;
  size?: CoverSize;
  className?: string;
  priority?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isHydrated = useHydrated();
  const [decodedUrl, setDecodedUrl] = useState(isHydrated ? null : coverUrl);

  async function showOnceDecoded(image: HTMLImageElement) {
    try {
      await image.decode();
      setDecodedUrl(coverUrl);
    } catch {
      setFailedUrl(coverUrl);
    }
  }

  return (
    <BookVolume
      viewTransitionName={copy ? undefined : `cover-${id}`}
      className={cn(flies ? "view-cover" : "view-cover-in-layout", className)}
    >
      {failedUrl === coverUrl ? (
        <span className="@container flex size-full items-center justify-center p-2 text-center text-2xs text-muted-foreground">
          <span className="@max-[5rem]:sr-only">Cover unavailable</span>
        </span>
      ) : (
        <img
          key={coverUrl}
          className={cn(
            "size-full object-cover transition-opacity duration-300",
            flies || copy || decodedUrl === coverUrl
              ? ""
              : "invisible opacity-0",
          )}
          {...coverImage(coverUrl, size)}
          alt={title}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          onLoad={({ currentTarget }) => showOnceDecoded(currentTarget)}
          onError={() => setFailedUrl(coverUrl)}
        />
      )}
    </BookVolume>
  );
}
