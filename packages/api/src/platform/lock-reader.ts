import type { Transaction } from "@fabula/db/connection";
import { user } from "@fabula/db/schema";
import { eq } from "drizzle-orm";

export async function lockReader(transaction: Transaction, userId: string) {
  await transaction
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, userId))
    .for("no key update");
}
