import { coverImage } from "../../shared/books/cover-image";

export function CoverGlow({ coverUrl }: { coverUrl: string }) {
  return (
    <img
      key={coverUrl}
      {...coverImage(coverUrl, "small")}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full scale-130 object-cover opacity-25 blur-3xl saturate-150 dark:opacity-55"
    />
  );
}
