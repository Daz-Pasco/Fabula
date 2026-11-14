import {
  type AssistantSettingsUpdate,
  defaultAssistantSettings,
  sameAssistantSettings,
} from "@fabula/contracts/assistant/settings";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { lockReader } from "../../platform/lock-reader";
import { selectSettings, writeSettings } from "./queries/settings";

export async function readSettings(transaction: Transaction, userId: string) {
  return (
    (await selectSettings(transaction, userId)) ?? defaultAssistantSettings
  );
}

export async function saveSettings(
  transaction: Transaction,
  userId: string,
  { expected, settings }: AssistantSettingsUpdate,
) {
  await lockReader(transaction, userId);

  const saved = await readSettings(transaction, userId);

  if (sameAssistantSettings(saved, settings)) return;
  if (!sameAssistantSettings(saved, expected)) throw new ConflictError();

  await writeSettings(transaction, userId, settings);
}
