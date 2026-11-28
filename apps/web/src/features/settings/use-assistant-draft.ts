import {
  type AssistantSettings,
  assistantSettingsSchema,
  sameAssistantSettings,
} from "@fabula/contracts/assistant/settings";
import { useState } from "react";
import { useSaveAssistant } from "./use-save-assistant";

interface Edits {
  values: Partial<AssistantSettings>;
  startedFrom: AssistantSettings;
}

export function useAssistantDraft(saved: AssistantSettings) {
  const [edits, setEdits] = useState<Edits | null>(null);
  const draft: AssistantSettings = { ...saved, ...edits?.values };
  const hasEdits = edits !== null && !sameAssistantSettings(draft, saved);
  const checked = assistantSettingsSchema.safeParse(draft);
  const { run, forgetRetry, isPending } = useSaveAssistant();

  if (edits && !hasEdits && !isPending) setEdits(null);

  return {
    draft,
    change: (next: Partial<AssistantSettings>) => {
      if (!hasEdits) forgetRetry();
      setEdits((current) => ({
        values: { ...current?.values, ...next },
        startedFrom: current?.startedFrom ?? saved,
      }));
    },
    hasEdits,
    isOutdated:
      hasEdits &&
      !sameAssistantSettings(edits.startedFrom, saved) &&
      !isPending,
    canSave: checked.success,
    isSaving: isPending,
    keepEdits: () =>
      setEdits((current) => current && { ...current, startedFrom: saved }),
    discardEdits: () => setEdits(null),
    save: () => {
      if (!edits || !checked.success) return;

      const settings = checked.data;

      run(
        { expected: edits.startedFrom, settings },
        {
          onSaved: (confirmed) => {
            if (!sameAssistantSettings(confirmed, settings)) return;

            setEdits((current) =>
              current && current !== edits
                ? { ...current, startedFrom: confirmed }
                : null,
            );
          },
        },
      );
    },
  };
}
