import { toast } from "@fabula/ui/primitives/toaster";
import { useMutation } from "@tanstack/react-query";
import { signOut } from "./account-requests";
import { useSession } from "./session";

export function useSignOut() {
  const session = useSession();

  return useMutation({
    mutationFn: () => signOut(session),
    onError: () => toast.error("Could not sign out. Try again."),
  });
}
