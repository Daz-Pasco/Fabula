import type { Transaction } from "@fabula/db/connection";
import { selectNotes } from "./queries/notes";
import { runsExist } from "./queries/runs";

export type Notes = Awaited<ReturnType<typeof selectNotes>>;

export interface Memory {
  notes: Notes;
  runIds: string[];
}

export async function isMemoryCurrent(
  transaction: Transaction,
  userId: string,
  { notes, runIds }: Memory,
) {
  const current = await selectNotes(transaction, userId);

  return (
    current?.runId === notes?.runId &&
    current?.text === notes?.text &&
    (await runsExist(transaction, userId, runIds))
  );
}
