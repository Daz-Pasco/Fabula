import {
  type MutationKey,
  type QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useRef } from "react";
import { nextOperation, type Operation, StartOver } from "./operation";
import { readAgain, refreshAfterChange } from "./refresh-after-change";
import { hasCode } from "./rpc-error";

type Outcome<Saved, Current> = { saved: Saved } | { conflict: Current };

export function useOperation<Change, Saved, Current = never>({
  send,
  reload,
  affects,
  derived,
  mutationKey,
  isSame,
}: {
  send: (
    change: Change,
    operationId: string,
    isRepeated: boolean,
  ) => Promise<Saved>;
  reload?: (change: Change) => Promise<Current>;
  affects: QueryKey;
  derived?: QueryKey;
  mutationKey?: MutationKey;
  isSame?: (a: Change, b: Change) => boolean;
}) {
  const queryClient = useQueryClient();
  const unsettled = useRef<Operation<Change>>(undefined);
  const changed = { affects, derived };

  async function attempt(
    operation: Operation<Change>,
    isRepeated: boolean,
  ): Promise<Outcome<Saved, Current>> {
    const { change, operationId } = operation;

    unsettled.current = operation;

    try {
      return { saved: await send(change, operationId, isRepeated) };
    } catch (error) {
      if (error instanceof StartOver) {
        return attempt(nextOperation<Change>(error.change, undefined), false);
      }
      if (reload && hasCode(error, "CONFLICT")) {
        return { conflict: await reload(change) };
      }
      throw error;
    }
  }

  const mutation = useMutation({
    mutationKey,
    mutationFn: async (
      first: Operation<Change>,
    ): Promise<Outcome<Saved, Current>> => {
      const isRepeated = first.operationId === unsettled.current?.operationId;
      const outcome = await attempt(first, isRepeated);

      unsettled.current = undefined;

      return outcome;
    },
    onMutate: () => Date.now(),
    onSuccess: async (outcome, _operation, sentAt) => {
      if ("saved" in outcome) {
        await refreshAfterChange(queryClient, changed, sentAt);
      } else {
        void readAgain(queryClient, changed);
      }
    },
    onError: () => {
      void readAgain(queryClient, changed);
    },
  });
  const outcome = mutation.data;
  function forgetRetry() {
    unsettled.current = undefined;
  }

  return {
    run: (
      change: Change,
      {
        onSaved,
        onConflict,
        onFailed,
      }: {
        onSaved?: (saved: Saved) => void;
        onConflict?: () => void;
        onFailed?: () => void;
      } = {},
    ) =>
      mutation.mutate(nextOperation(change, unsettled.current, isSame), {
        onSuccess: (outcome) => {
          if ("saved" in outcome) onSaved?.(outcome.saved);
          else onConflict?.();
        },
        onError: onFailed,
      }),
    forgetRetry,
    dismiss: () => {
      forgetRetry();
      mutation.reset();
    },
    isPending: mutation.isPending,
    conflict: outcome && "conflict" in outcome ? outcome.conflict : null,
    isMissing: hasCode(mutation.error, "NOT_FOUND"),
    isFailed: mutation.isError,
    failed: mutation.isError
      ? { ...mutation.variables, sentAt: mutation.submittedAt }
      : undefined,
    error: mutation.error,
  };
}
