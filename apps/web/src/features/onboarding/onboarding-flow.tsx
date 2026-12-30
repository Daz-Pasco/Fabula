import { unsavedRevision } from "@fabula/contracts/preferences";
import { toast } from "@fabula/ui/primitives/toaster";
import { useState } from "react";
import { type Choices, workIds } from "../preferences/choices";
import { useSavePreferences } from "../preferences/use-save-preferences";
import { BooksStep } from "./books-step";
import { GenresStep } from "./genres-step";
import type { Step } from "./onboarding-search";

const nothingChosen: Choices = { genres: [], favorites: [] };

export function OnboardingFlow({
  step: requested,
  onStepChange,
  onDone,
}: {
  step: Step;
  onStepChange: (step: Step) => void;
  onDone: () => void;
}) {
  const [choices, setChoices] = useState(nothingChosen);
  const { run, isPending, isFailed } = useSavePreferences();
  const [isDone, setIsDone] = useState(false);
  const isSaving = isPending || isDone;
  const [hasMoved, setHasMoved] = useState(false);
  const step = isSaving ? "books" : hasMoved ? requested : "genres";

  function finish() {
    setIsDone(true);
    onDone();
  }

  if (step === "genres") {
    return (
      <GenresStep
        genres={choices.genres}
        onChange={(genres) => {
          setChoices({ ...choices, genres });
          if (!genres.length) setHasMoved(false);
        }}
        onContinue={() => {
          setHasMoved(true);
          onStepChange("books");
        }}
      />
    );
  }

  return (
    <BooksStep
      choices={choices}
      onChange={(favorites) => setChoices({ ...choices, favorites })}
      onBack={() => onStepChange("genres")}
      onFinish={() =>
        run(
          {
            expectedRevision: unsavedRevision,
            genres: choices.genres,
            favoriteWorkIds: workIds(choices.favorites),
          },
          {
            onSaved: finish,
            onConflict: () => {
              toast.info(
                "You had already finished the setup. Change your choices in Settings.",
              );
              finish();
            },
          },
        )
      }
      isSaving={isSaving}
      isFailed={isFailed}
    />
  );
}
