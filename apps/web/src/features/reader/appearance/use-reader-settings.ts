import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import { toast } from "@fabula/ui/primitives/toaster";
import {
  focusManager,
  useMutation,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { useApp } from "../../../app/context";
import { settingsQuery } from "../reader-queries";

const saveDelay = 1_000;

export function useReaderSettings() {
  const { orpc, queryClient } = useApp();
  const query = settingsQuery(orpc);
  const { data: settings } = useSuspenseQuery(query);
  const saved = useRef(settings);
  const pending = useRef<{
    chosen: ReaderSettings;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const { mutate } = useMutation({
    scope: { id: "reader-settings" },
    mutationFn: (chosen: ReaderSettings) =>
      orpc.reader.saveSettings.call(chosen, { context: { keepalive: true } }),
    onSuccess: (confirmed) => {
      saved.current = confirmed;
    },
    onError: (_error, chosen) => {
      toast.error("Could not save the appearance. Try again.", {
        id: "appearance",
      });

      if (queryClient.getQueryData(query.queryKey) === chosen) {
        queryClient.setQueryData(query.queryKey, saved.current);
      }
    },
  });

  const flush = useCallback(() => {
    if (!pending.current) return;

    const { timer, chosen } = pending.current;
    pending.current = null;
    clearTimeout(timer);
    mutate(chosen);
  }, [mutate]);

  useEffect(() => {
    const stop = focusManager.subscribe((visible) => {
      if (!visible) flush();
    });

    return () => {
      stop();
      flush();
    };
  }, [flush]);

  function change(next: ReaderSettings) {
    const chosen = queryClient.setQueryData(query.queryKey, next);

    if (!chosen) return;

    clearTimeout(pending.current?.timer);
    pending.current = { chosen, timer: setTimeout(flush, saveDelay) };
  }

  return { settings, change };
}
