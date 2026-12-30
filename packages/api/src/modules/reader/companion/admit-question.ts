import type { TextVersion } from "@fabula/contracts/reader";
import type { Question } from "@fabula/contracts/reader/companion";
import { hasPoint, hasRange } from "@fabula/contracts/reader/outline";
import type { Transaction } from "@fabula/db/connection";
import { isModelAvailable } from "../../../integrations/claude/haiku";
import {
  NotFoundError,
  TooManyRequestsError,
} from "../../../platform/failures";
import { lockReader } from "../../../platform/lock-reader";
import { countSiteQuestion } from "../../../platform/rate-limit";
import { readSettings } from "../../assistant";
import { openVersion } from "../open-text";
import { limits } from "./limits";
import { clearOldQuestions, countQuestions, insertQuestion } from "./queries";

async function countIn(
  transaction: Transaction,
  userId: string,
  signal: AbortSignal,
) {
  await lockReader(transaction, userId);
  await clearOldQuestions(transaction, userId);

  const { lastMinute, lastDay } = await countQuestions(transaction, userId);

  if (
    lastMinute >= limits.questionsPerMinute ||
    lastDay >= limits.questionsPerDay
  ) {
    throw new TooManyRequestsError();
  }

  await insertQuestion(transaction, userId);
  signal.throwIfAborted();
  await countSiteQuestion();
}

export async function admitQuestion(
  transaction: Transaction,
  userId: string,
  { textId, digest, readTo, selection }: Question & TextVersion,
  signal: AbortSignal,
) {
  const text = await openVersion(transaction, userId, textId, digest);

  if (
    !hasPoint(text.outline, readTo) ||
    (selection && !hasRange(text.outline, selection))
  ) {
    throw new NotFoundError();
  }

  if (isModelAvailable()) await countIn(transaction, userId, signal);

  return { text, settings: await readSettings(transaction, userId) };
}
