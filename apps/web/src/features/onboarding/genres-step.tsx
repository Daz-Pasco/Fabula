import { Button } from "@fabula/ui/primitives/button";
import { GenrePicker } from "../preferences/genre-picker";
import { CoverWall } from "./cover-wall";
import { StepLayout } from "./step-layout";

export function GenresStep({
  genres,
  onChange,
  onContinue,
}: {
  genres: string[];
  onChange: (genres: string[]) => void;
  onContinue: () => void;
}) {
  return (
    <StepLayout
      step={1}
      title="What do you like to read?"
      description="Choose at least one genre. You can change your mind later in Settings."
      actions={
        <Button
          size="xl"
          className="w-full"
          disabled={!genres.length}
          focusableWhenDisabled
          onClick={onContinue}
        >
          Choose books
        </Button>
      }
      books={<CoverWall genres={genres} />}
    >
      <GenrePicker genres={genres} onChange={onChange} />
    </StepLayout>
  );
}
