import type { Transaction } from "@fabula/db/connection";
import { assistantNotes } from "@fabula/db/schema";
import { eq } from "drizzle-orm";

export async function selectNotes(transaction: Transaction, userId: string) {
  const [notes] = await transaction
    .select({ text: assistantNotes.text, runId: assistantNotes.runId })
    .from(assistantNotes)
    .where(eq(assistantNotes.userId, userId));

  return notes;
}

export async function saveNotes(
  transaction: Transaction,
  notes: typeof assistantNotes.$inferInsert,
) {
  await transaction
    .insert(assistantNotes)
    .values(notes)
    .onConflictDoUpdate({
      target: assistantNotes.userId,
      set: { text: notes.text, runId: notes.runId },
    });
}

export async function deleteNotes(transaction: Transaction, userId: string) {
  await transaction
    .delete(assistantNotes)
    .where(eq(assistantNotes.userId, userId));
}
