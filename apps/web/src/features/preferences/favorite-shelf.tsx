import type { WorkSummary } from "@fabula/contracts/catalog";
import { X } from "lucide-react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { BookCover } from "../../shared/books/book-cover";
import { bookName } from "../../shared/books/book-name";
import { toggleFavorite } from "./choices";
import { focusAfterRemoval, landOnShelf, shelvedCover } from "./shelf-landing";

const boardSize = 6;

export function FavoriteShelf({
  favorites,
  onChange,
}: {
  favorites: WorkSummary[];
  onChange: (favorites: WorkSummary[]) => void;
}) {
  const shelf = useRef<HTMLDivElement>(null);
  const boards =
    favorites.length < boardSize
      ? [favorites]
      : [favorites.slice(0, boardSize), favorites.slice(boardSize)];

  function remove(work: WorkSummary) {
    flushSync(() => onChange(toggleFavorite(favorites, work)));
    focusAfterRemoval(shelf.current, favorites.indexOf(work));
  }

  return (
    <div ref={shelf} className="flex flex-col gap-5">
      {boards.map((works, board) => (
        <div key={board === 0 ? "first" : "second"} className="animate-fade-up">
          <ul
            aria-label={board === 0 ? "Favorite books" : "More favorite books"}
            className="grid grid-cols-6 items-end gap-2.5 px-2.5"
          >
            {works.map((work) => (
              <li key={work.id}>
                <button
                  type="button"
                  ref={landOnShelf}
                  {...shelvedCover(work.id)}
                  aria-label={`Remove ${bookName(work)}`}
                  title={bookName(work)}
                  onClick={() => remove(work)}
                  className="group/shelved relative block w-full cursor-pointer rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-focus"
                >
                  <BookCover work={work} copy className="rounded-sm" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center rounded-sm bg-black/55 text-white opacity-0 transition-opacity group-hover/shelved:opacity-100 group-focus-visible/shelved:opacity-100"
                  >
                    <X className="size-4" />
                  </span>
                </button>
              </li>
            ))}
            {works.length < boardSize ? (
              <li
                aria-hidden="true"
                className="aspect-2/3 rounded-sm border border-dashed border-foreground/20"
              />
            ) : null}
          </ul>
          <div aria-hidden="true" className="h-2 rounded-sm bg-foreground/12" />
        </div>
      ))}
    </div>
  );
}
