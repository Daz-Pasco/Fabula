import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import type { Transaction } from "@fabula/db/connection";
import { readerSettings } from "@fabula/db/schema";
import { eq } from "drizzle-orm";

export async function selectSettings(
  transaction: Transaction,
  userId: string,
): Promise<ReaderSettings | undefined> {
  const [row] = await transaction
    .select({
      theme: readerSettings.theme,
      font: readerSettings.font,
      fontSize: readerSettings.fontSize,
      lineHeight: readerSettings.lineHeight,
      flow: readerSettings.flow,
    })
    .from(readerSettings)
    .where(eq(readerSettings.userId, userId));

  return row;
}

export async function writeSettings(
  transaction: Transaction,
  userId: string,
  settings: ReaderSettings,
) {
  await transaction
    .insert(readerSettings)
    .values({ userId, ...settings })
    .onConflictDoUpdate({ target: readerSettings.userId, set: settings });
}
