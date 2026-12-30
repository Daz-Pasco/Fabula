import type { PersonalDocument } from "@fabula/contracts/reader";
import { BookVolume } from "@fabula/ui/components/book-volume";
import { cn } from "@fabula/ui/utils/cn";
import { useState } from "react";

const cloths = [
  "bg-[#7c3f2c]",
  "bg-[#1f4d4a]",
  "bg-[#3b3f73]",
  "bg-[#6b2d4c]",
  "bg-[#4a5324]",
  "bg-[#2d4a68]",
];

function clothOf(id: string) {
  const sum = [...id].reduce((total, sign) => total + sign.charCodeAt(0), 0);

  return cloths[sum % cloths.length];
}

export function DocumentCover({ document }: { document: PersonalDocument }) {
  const { id, title, author, coverUrl, format, state } = document;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <BookVolume>
      {coverUrl && coverUrl !== failedUrl ? (
        <img
          key={coverUrl}
          src={coverUrl}
          alt=""
          loading="lazy"
          draggable={false}
          className="size-full object-cover"
          onError={() => setFailedUrl(coverUrl)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "flex size-full flex-col justify-between gap-2 p-3",
            state === "ready"
              ? cn("text-white", clothOf(id))
              : "text-muted-foreground",
          )}
        >
          <span className="line-clamp-5 text-sm leading-tight font-semibold wrap-anywhere">
            {title}
          </span>
          <span className="line-clamp-2 text-xs">
            {author ?? format.toUpperCase()}
          </span>
        </span>
      )}
    </BookVolume>
  );
}
