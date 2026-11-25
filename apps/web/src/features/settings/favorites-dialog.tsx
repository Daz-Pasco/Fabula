import type { WorkSummary } from "@fabula/contracts/catalog";
import { maxFavoriteWorks } from "@fabula/contracts/preferences";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Plus } from "lucide-react";
import { BookPicker } from "../preferences/book-picker";
import { bookChooser } from "../preferences/shelf-landing";

export function FavoritesDialog({
  genres,
  favorites,
  onChange,
}: {
  genres: string[];
  favorites: WorkSummary[];
  onChange: (favorites: WorkSummary[]) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger
        {...bookChooser}
        className={buttonVariants({ variant: "outline" })}
      >
        <Plus aria-hidden="true" />
        Choose books
      </DialogTrigger>
      <DialogContent className="h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-4xl">
        <DialogTitle>Choose your favorite books</DialogTitle>
        <div className="-mx-5 -my-2 overflow-y-auto px-5 py-2">
          <BookPicker
            genres={genres}
            favorites={favorites}
            onChange={onChange}
          />
        </div>
        <DialogFooter className="items-center justify-between">
          <span className="text-muted-foreground tabular-nums">
            {favorites.length} of {maxFavoriteWorks} chosen
          </span>
          <DialogClose className={buttonVariants()}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
