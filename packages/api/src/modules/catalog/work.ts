import type { Transaction } from "@fabula/db/connection";
import { selectWorkEditions } from "./queries";
import { coverUrl, toSummary } from "./summary";

type EditionRow = Awaited<ReturnType<typeof selectWorkEditions>>[number];

function findDatedEdition(rows: EditionRow[]) {
  const first = rows.find(({ edition }) => edition.published);

  return first ?? (rows.length === 1 ? rows[0] : undefined);
}

export async function readWork(transaction: Transaction, id: string) {
  const rows = await selectWorkEditions(transaction, id);
  const [first] = rows;

  if (!first) return null;

  const dated = findDatedEdition(rows);

  return {
    work: toSummary(first.summary),
    editions: rows.map((row) => ({
      ...row.edition,
      year: row === dated ? row.summary.year : null,
      coverUrl: coverUrl(row.edition.id),
    })),
  };
}
