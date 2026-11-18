import type { Reader } from "@fabula/contracts/community";
import { Link } from "@tanstack/react-router";

export function ReaderLink({
  reader,
}: {
  reader: Pick<Reader, "id" | "name">;
}) {
  return (
    <Link
      to="/readers/$readerId"
      params={{ readerId: reader.id }}
      className="rounded-sm text-label wrap-anywhere outline-none transition-colors hover:text-link focus-visible:ring-3 focus-visible:ring-focus"
    >
      {reader.name}
    </Link>
  );
}
