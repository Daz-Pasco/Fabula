import { arriveFrom } from "@fabula/ui/utils/arrive";

export const offeredCover = (workId: string) => ({ "data-offered": workId });
export const shelvedCover = (workId: string) => ({ "data-shelved": workId });

export const bookChooser = { "data-book-chooser": "" };

export function landOnShelf(book: HTMLElement | null) {
  const workId = book?.dataset.shelved;
  const offered =
    workId && document.querySelector(`[data-offered="${CSS.escape(workId)}"]`);

  if (book && offered) arriveFrom(offered, book);
}

export function focusAfterRemoval(shelf: HTMLElement | null, place: number) {
  const books = shelf?.querySelectorAll<HTMLElement>("[data-shelved]");
  const next =
    books?.[place] ??
    books?.[place - 1] ??
    document.querySelector<HTMLElement>("[data-book-chooser], [data-offered]");

  next?.focus();
}
