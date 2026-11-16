import type { DialogProps } from "@fabula/ui/primitives/dialog";
import type { MutationKey } from "@tanstack/react-query";
import { useApp } from "../app/context";

export function useStayWhileSending(
  mutationKey: MutationKey,
): NonNullable<DialogProps["onOpenChange"]> {
  const { queryClient } = useApp();

  return (open, details) => {
    if (!open && queryClient.isMutating({ mutationKey })) details.cancel();
  };
}
