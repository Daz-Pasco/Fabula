import type { Reader } from "@fabula/contracts/community";

export const readerSince = ({ since }: Pick<Reader, "since">) =>
  `Reader since ${since.slice(0, 4)}`;
