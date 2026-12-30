import {
  defaultReaderSettings,
  type ReaderSettings,
} from "@fabula/contracts/reader/settings";
import type { Transaction } from "@fabula/db/connection";
import { selectSettings, writeSettings } from "./queries/settings";

export async function readSettings(transaction: Transaction, userId: string) {
  return (await selectSettings(transaction, userId)) ?? defaultReaderSettings;
}

export async function saveSettings(
  transaction: Transaction,
  userId: string,
  settings: ReaderSettings,
) {
  await writeSettings(transaction, userId, settings);

  return settings;
}
