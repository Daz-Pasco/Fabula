import { getDatabase, snapshot } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { z } from "zod";
import { isModelAvailable } from "../../integrations/claude/haiku";
import { UnavailableError } from "../../platform/failures";
import { runOnce, runOperation } from "../../platform/operations";
import { protectedProcedures } from "../../platform/procedures";
import { admitMessage } from "./admit";
import { repeatAnswer, writeAnswer } from "./answer";
import { clearChat, clearingOutcome, readMessages, readRun } from "./chat";
import { decideAction } from "./decide";
import { readSettings, saveSettings } from "./settings";
import { stopRun } from "./stop";

const { assistant } = protectedProcedures;

export const assistantRouter = {
  status: assistant.status.handler(() => ({ available: isModelAvailable() })),
  settings: assistant.settings.handler(({ context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readSettings(transaction, actor.id),
      snapshot,
    ),
  ),
  saveSettings: assistant.saveSettings.handler(
    ({ input, path, context: { actor } }) =>
      getDatabase().transaction(async (transaction) => {
        await runOnce(
          transaction,
          { actor, path, input, result: z.null() },
          async () => {
            await saveSettings(transaction, actor.id, input);
            return null;
          },
        );

        return readSettings(transaction, actor.id);
      }),
  ),
  messages: assistant.messages.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readMessages(transaction, actor.id, input.before),
      snapshot,
    ),
  ),
  clear: assistant.clear.handler(
    async ({ input, path, context: { actor } }) => {
      const outcome = await runOperation(
        { actor, path, input, result: clearingOutcome },
        (transaction) => clearChat(transaction, actor.id, input),
      );

      if (outcome) throw new ConflictError();

      return outcome;
    },
  ),
  run: assistant.run.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readRun(transaction, actor.id, input.runId),
      snapshot,
    ),
  ),
  send: assistant.send.handler(
    async ({ input, signal, context: { actor } }) => {
      if (!isModelAvailable()) throw new UnavailableError();

      const { answered } = await getDatabase().transaction((transaction) =>
        admitMessage(transaction, actor.id, input),
      );

      return answered
        ? repeatAnswer(answered)
        : writeAnswer(actor, input, signal);
    },
  ),
  stop: assistant.stop.handler(async ({ input, context: { actor } }) => {
    await getDatabase().transaction((transaction) =>
      stopRun(transaction, actor.id, input.runId),
    );
    return null;
  }),
  decide: assistant.decide.handler(({ input, context: { actor } }) =>
    getDatabase().transaction((transaction) =>
      decideAction(transaction, actor.id, input),
    ),
  ),
};
