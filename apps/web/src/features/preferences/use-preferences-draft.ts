import type { Preferences } from "@fabula/contracts/preferences";
import { useState } from "react";
import { type Choices, sameChoices, workIds } from "./choices";
import { useSavePreferences } from "./use-save-preferences";

interface Edits {
  values: Partial<Choices>;
  startedFrom: number;
}

export function usePreferencesDraft(saved: Preferences) {
  const [edits, setEdits] = useState<Edits | null>(null);
  const update = useSavePreferences();
  const draft: Preferences = { ...saved, ...edits?.values };
  const hasEdits = edits !== null && !sameChoices(draft, saved);

  if (edits && !hasEdits && !update.isPending) setEdits(null);

  function save({
    onSaved,
    onFailed,
  }: {
    onSaved: () => void;
    onFailed?: () => void;
  }) {
    update.run(
      {
        expectedRevision: edits?.startedFrom ?? saved.revision,
        genres: draft.genres,
        favoriteWorkIds: workIds(draft.favorites),
      },
      {
        onSaved: ({ revision }) => {
          setEdits((current) =>
            current && current !== edits
              ? { ...current, startedFrom: revision }
              : null,
          );
          onSaved();
        },
        onFailed,
      },
    );
  }

  return {
    draft,
    hasEdits,
    isOutdated:
      hasEdits && edits.startedFrom !== saved.revision && !update.isPending,
    isPending: update.isPending,
    change: (values: Partial<Choices>) =>
      setEdits({
        values: { ...edits?.values, ...values },
        startedFrom: edits?.startedFrom ?? saved.revision,
      }),
    save,
    keepEdits: () =>
      setEdits({ values: edits?.values ?? {}, startedFrom: saved.revision }),
    discardEdits: () => setEdits(null),
  };
}
