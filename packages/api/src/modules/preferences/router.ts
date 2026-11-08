import { preferencesSchema } from "@fabula/contracts/preferences";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { runOperation } from "../../platform/operations";
import { protectedProcedures } from "../../platform/procedures";
import { readPreferences } from "./read";
import { updatePreferences } from "./update";

const { preferences } = protectedProcedures;

export const preferencesRouter = {
  get: preferences.get.handler(({ context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readPreferences(transaction, actor.id),
      snapshot,
    ),
  ),
  update: preferences.update.handler(({ input, path, context: { actor } }) =>
    runOperation(
      { actor, path, input, result: preferencesSchema },
      (transaction) => updatePreferences(transaction, actor.id, input),
    ),
  ),
};
