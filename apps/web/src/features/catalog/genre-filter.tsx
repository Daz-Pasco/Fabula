import type { Ref } from "react";
import { FilterChips } from "../../shared/filter-chips";

const fold = (genre: string) => genre.trim().toLowerCase();

export function GenreFilter({
  allRef,
  genres,
  value,
  onChange,
}: {
  allRef: Ref<HTMLButtonElement>;
  genres: readonly { genre: string }[];
  value: string;
  onChange: (genre: string) => void;
}) {
  const labels = genres.map(({ genre }) => genre);
  const wanted = value.trim();
  const known = labels.find((label) => fold(label) === fold(wanted));
  const shown = wanted && !known ? [wanted, ...labels] : labels;

  return (
    <div className="flex min-w-0 flex-1 basis-40">
      <FilterChips
        label="Filter by genre"
        value={known ?? wanted}
        options={[
          { value: "", label: "All" },
          ...shown.map((genre) => ({ value: genre, label: genre })),
        ]}
        firstRef={allRef}
        onChange={onChange}
      />
    </div>
  );
}
