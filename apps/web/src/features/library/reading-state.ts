import { type LibraryEntry, readingStates } from "@fabula/contracts/library";

export const readingStateLabels = {
  wishlist: "Want to read",
  reading: "Reading",
  completed: "Completed",
  abandoned: "Abandoned",
} satisfies Record<LibraryEntry["state"], string>;

export const readingStateVariants = {
  wishlist: "secondary",
  reading: "accent",
  completed: "success",
  abandoned: "muted",
} as const satisfies Record<LibraryEntry["state"], string>;

export const readingStateOptions = readingStates.map((value) => ({
  value,
  label: readingStateLabels[value],
}));

export function describeEntry({
  state,
  rating,
}: Pick<LibraryEntry, "state" | "rating">) {
  return `${readingStateLabels[state]}, ${rating ? `${rating} / 5` : "not rated"}`;
}
