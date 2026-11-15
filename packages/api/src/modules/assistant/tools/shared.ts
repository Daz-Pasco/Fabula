import type { WorkSummary } from "@fabula/contracts/catalog";
import { z } from "zod";

export const listSize = z.number().int().min(1).max(8).default(5);

export const forChange = z
  .boolean()
  .default(false)
  .describe(
    "True only when reading to prepare a change that the reader explicitly requested.",
  );

export function describeBook({ coverUrl: _, year, ...book }: WorkSummary) {
  return { ...book, editionYear: year };
}
