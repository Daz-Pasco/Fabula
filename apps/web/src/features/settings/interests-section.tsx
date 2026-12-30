import { maxFavoriteWorks } from "@fabula/contracts/preferences";
import { toast } from "@fabula/ui/primitives/toaster";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { FavoriteShelf } from "../preferences/favorite-shelf";
import { GenrePicker } from "../preferences/genre-picker";
import { OutdatedDraft } from "../preferences/outdated-draft";
import { usePreferencesDraft } from "../preferences/use-preferences-draft";
import { FavoritesDialog } from "./favorites-dialog";
import { SettingsGroup } from "./section";
import { UnsavedChanges } from "./unsaved-changes";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

export function InterestsSection() {
  const { orpc } = useApp();
  const { data } = useSuspenseQuery(orpc.preferences.get.queryOptions());
  const preferences = usePreferencesDraft(data);
  const {
    draft: { genres, favorites },
    change,
  } = preferences;

  return (
    <>
      <SettingsGroup
        id="genres-title"
        title="Favorite genres"
        description="The kinds of books you want to see more of."
      >
        <div className="p-4 sm:p-5">
          <GenrePicker
            genres={genres}
            onChange={(next) => change({ genres: next })}
          />
        </div>
      </SettingsGroup>
      <SettingsGroup
        id="favorites-title"
        title="Favorite books"
        description={`Up to ${maxFavoriteWorks} books you love. Select one to remove it.`}
        action={
          <FavoritesDialog
            genres={genres}
            favorites={favorites}
            onChange={(next) => change({ favorites: next })}
          />
        }
      >
        <div className="p-4 pt-6 sm:p-5 sm:pt-6">
          <FavoriteShelf
            favorites={favorites}
            onChange={(next) => change({ favorites: next })}
          />
        </div>
      </SettingsGroup>
      {preferences.hasEdits ? <UnsavedChangesGuard /> : null}
      {preferences.isOutdated ? (
        <OutdatedDraft
          subject="interests"
          keepEdits={preferences.keepEdits}
          discardEdits={preferences.discardEdits}
        />
      ) : preferences.hasEdits ? (
        <UnsavedChanges
          isSaving={preferences.isPending}
          onDiscard={preferences.discardEdits}
          onSave={() =>
            preferences.save({
              onSaved: () => toast.success("Interests saved"),
              onFailed: () =>
                toast.error("Could not save your interests. Try again."),
            })
          }
        />
      ) : null}
    </>
  );
}
