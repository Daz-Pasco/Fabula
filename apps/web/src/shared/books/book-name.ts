import type { WorkSummary } from "@fabula/contracts/catalog";

export const bookName = ({ title, authors }: WorkSummary) =>
  `${title} by ${authors.join(", ")}`;
