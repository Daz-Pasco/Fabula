import {
  ToggleGroup,
  ToggleGroupItem,
} from "@fabula/ui/primitives/toggle-group";
import { useGenreOptions } from "./use-genre-options";

export function GenrePicker({
  genres,
  onChange,
}: {
  genres: string[];
  onChange: (genres: string[]) => void;
}) {
  function change(next: string[]) {
    const kept = new Set(next);
    onChange([
      ...new Set([...genres.filter((genre) => kept.has(genre)), ...next]),
    ]);
  }

  return (
    <ToggleGroup
      multiple
      aria-label="Favorite genres"
      value={genres}
      onValueChange={change}
      className="gap-2"
    >
      {useGenreOptions(genres).map((genre) => (
        <ToggleGroupItem key={genre} value={genre} size="lg">
          {genre}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
