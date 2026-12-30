import type { WorkSummary } from "@fabula/contracts/catalog";
import { SearchInput } from "@fabula/ui/components/search-input";
import { Chip, ChipGroup } from "@fabula/ui/primitives/chip-group";
import { useState } from "react";
import { OfferedBooks } from "./offered-books";
import type { Shelf } from "./shelf-query";

const yourGenres = "your-genres";
const wholeCatalog = "catalog";

export function BookPicker({
  genres,
  favorites,
  onChange,
}: {
  genres: string[];
  favorites: WorkSummary[];
  onChange: (favorites: WorkSummary[]) => void;
}) {
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(
    genres.length ? yourGenres : wholeCatalog,
  );
  const filter = availableFilter(chosen, genres);
  const query = text.trim();

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <SearchInput
          aria-label="Search books by title or author"
          placeholder="Search by title or author"
          maxLength={240}
          value={text}
          onValueChange={setText}
        />
        {query ? null : (
          <ChipGroup
            aria-label="Show books from"
            className="flex-wrap"
            value={filter}
            onValueChange={(next) => {
              if (next !== null) setChosen(next);
            }}
          >
            {genres.length ? <Chip value={yourGenres}>Your genres</Chip> : null}
            {genres.length > 1
              ? genres.map((genre) => (
                  <Chip key={genre} value={genre}>
                    {genre}
                  </Chip>
                ))
              : null}
            <Chip value={wholeCatalog}>Whole catalog</Chip>
          </ChipGroup>
        )}
      </div>
      <OfferedBooks
        shelf={query ? { kind: "search", query } : shelfOf(filter, genres)}
        favorites={favorites}
        onChange={onChange}
      />
    </div>
  );
}

function availableFilter(chosen: string, genres: string[]) {
  if (!genres.length || chosen === wholeCatalog) return wholeCatalog;

  return genres.length > 1 && genres.includes(chosen) ? chosen : yourGenres;
}

function shelfOf(filter: string, genres: string[]): Shelf {
  if (filter === wholeCatalog) return { kind: "catalog" };

  return { kind: "genres", genres: filter === yourGenres ? genres : [filter] };
}
