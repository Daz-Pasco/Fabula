import type { ReadableText } from "@fabula/contracts/reader";
import type { TextRange } from "@fabula/contracts/reader/text";
import { toast } from "@fabula/ui/primitives/toaster";
import { useCreateBookmark } from "./use-bookmark-changes";
import { useBookmarkFailure } from "./use-bookmark-failure";

export function useAddBookmark(
  { id: textId, digest, textDigest }: ReadableText,
  renew: () => Promise<ReadableText>,
) {
  const { run, isPending } = useCreateBookmark(renew);
  const showFailure = useBookmarkFailure();

  return {
    isPending,
    add: (range: TextRange, onAdded?: () => void) =>
      run(
        { textId, digest, textDigest, range },
        {
          onSaved: () => {
            toast.success("Bookmark saved");
            onAdded?.();
          },
          onConflict: () =>
            toast.error(
              "This book has too many bookmarks. Delete one to add another.",
              { id: "bookmarks" },
            ),
          onFailed: () =>
            showFailure("Could not save the bookmark. Try again."),
        },
      ),
  };
}
