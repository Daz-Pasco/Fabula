import type { WorkSummary } from "@fabula/contracts/catalog";
import { maxFavoriteWorks } from "@fabula/contracts/preferences";
import { RollingNumber } from "@fabula/ui/components/rolling-number";
import { Swap } from "@fabula/ui/components/swap";
import { Alert, AlertDescription } from "@fabula/ui/primitives/alert";
import { Button } from "@fabula/ui/primitives/button";
import { ArrowLeft } from "lucide-react";
import { BookPicker } from "../preferences/book-picker";
import type { Choices } from "../preferences/choices";
import { FavoriteShelf } from "../preferences/favorite-shelf";
import { StepLayout } from "./step-layout";

export function BooksStep({
  choices: { genres, favorites },
  onChange,
  onBack,
  onFinish,
  isSaving,
  isFailed,
}: {
  choices: Choices;
  onChange: (favorites: WorkSummary[]) => void;
  onBack: () => void;
  onFinish: () => void;
  isSaving: boolean;
  isFailed: boolean;
}) {
  return (
    <StepLayout
      step={2}
      title="Choose your favorite books"
      description={`Choose at least one, up to ${maxFavoriteWorks}. Your first recommendations start from these.`}
      actions={
        <>
          <Button
            variant="outline"
            size="icon-xl"
            aria-label="Back to genres"
            disabled={isSaving}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <Button
            size="xl"
            className="flex-1"
            disabled={!favorites.length || isSaving}
            focusableWhenDisabled
            onClick={onFinish}
          >
            <Swap
              state={isSaving ? "saving" : "ready"}
              options={{ ready: "Finish setup", saving: "Saving…" }}
            />
          </Button>
        </>
      }
      books={
        <section
          aria-label="Catalog"
          inert={isSaving}
          className="px-5 sm:px-8 lg:py-10 lg:pr-0 lg:pl-12"
        >
          <BookPicker
            genres={genres}
            favorites={favorites}
            onChange={onChange}
          />
        </section>
      }
    >
      <div className="flex flex-col gap-3">
        <div inert={isSaving}>
          <FavoriteShelf favorites={favorites} onChange={onChange} />
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          <RollingNumber value={favorites.length} /> of {maxFavoriteWorks}{" "}
          chosen
        </p>
        {isFailed ? (
          <Alert variant="destructive">
            <AlertDescription>
              Your choices were not saved. Check your connection and try again.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </StepLayout>
  );
}
