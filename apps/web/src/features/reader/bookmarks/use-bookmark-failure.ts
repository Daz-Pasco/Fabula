import { toast } from "@fabula/ui/primitives/toaster";
import { useOnline } from "../../../shared/use-online";

export const bookmarksOffline =
  "You are offline. Changing bookmarks needs a connection.";

export function useBookmarkFailure() {
  const isOnline = useOnline();

  return (failure: string) => {
    toast.error(isOnline ? failure : bookmarksOffline, { id: "bookmarks" });
  };
}
