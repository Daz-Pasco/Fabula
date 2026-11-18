import type { BookReview } from "@fabula/contracts/community";
import { Badge } from "@fabula/ui/primitives/badge";
import { ReaderLink } from "./reader-link";

export function AuthorName({
  review: { author, isAlike },
}: {
  review: BookReview;
}) {
  return (
    <h3 className="flex flex-wrap items-center gap-2 text-label">
      <ReaderLink reader={author} />
      {author.isFriend ? <Badge shape="pill">Friend</Badge> : null}
      {isAlike ? (
        <Badge shape="pill" variant="muted">
          You rate books alike
        </Badge>
      ) : null}
    </h3>
  );
}
