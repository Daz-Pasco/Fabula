import type { AssistantSettings } from "@fabula/contracts/assistant/settings";
import type { Transaction } from "@fabula/db/connection";
import { assistantSettings } from "@fabula/db/schema";
import { eq } from "drizzle-orm";

export async function selectSettings(
  transaction: Transaction,
  userId: string,
): Promise<AssistantSettings | undefined> {
  const [settings] = await transaction
    .select({
      name: assistantSettings.name,
      color: assistantSettings.color,
      face: assistantSettings.face,
      tone: assistantSettings.tone,
      length: assistantSettings.length,
      avoidSpoilers: assistantSettings.avoidSpoilers,
      readerName: assistantSettings.readerName,
      wishes: assistantSettings.wishes,
    })
    .from(assistantSettings)
    .where(eq(assistantSettings.userId, userId));

  return settings;
}

export async function writeSettings(
  transaction: Transaction,
  userId: string,
  settings: AssistantSettings,
) {
  await transaction
    .insert(assistantSettings)
    .values({ userId, ...settings })
    .onConflictDoUpdate({ target: assistantSettings.userId, set: settings });
}
