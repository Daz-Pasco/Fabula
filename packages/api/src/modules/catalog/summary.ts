import type { WorkSummary } from "@fabula/contracts/catalog";
import { edition, work } from "@fabula/db/schema";

export const summaryColumns = {
  id: work.id,
  title: work.title,
  authors: work.authors,
  genres: work.genres,
  year: work.year,
  pages: edition.pages,
  editionId: edition.id.as("edition_id"),
};

type SummaryRow = Omit<WorkSummary, "coverUrl"> & { editionId: string };

export const coverUrl = (editionId: string) =>
  `/api/editions/${editionId}/cover`;

export function toSummary({ editionId, ...row }: SummaryRow): WorkSummary {
  return { ...row, coverUrl: coverUrl(editionId) };
}
