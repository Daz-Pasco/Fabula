import type { ProposalSummary } from "@fabula/contracts/assistant";
import { libraryEntrySchema } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { nextRevision } from "@fabula/db/revision";
import type { AssistantChange } from "@fabula/db/schema";
import { z } from "zod";
import { NotFoundError } from "../../../platform/failures";
import { selectWorks } from "../../catalog";
import { readLibraryEntry } from "../../library";
import { insertAction } from "../queries/actions";
import { defineTool } from "./define-tool";

const { id, state, rating, revision } = libraryEntrySchema.shape;
const entry = z.object({ id, expectedRevision: revision });

const libraryChange = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("add"), workId: z.string().min(1) }),
  entry
    .extend({
      kind: z.literal("update"),
      state: state.optional().describe("Leave out to keep the current one."),
      rating: rating
        .optional()
        .describe("Null clears it. Leave out to keep the current one."),
    })
    .refine((change) => change.state || change.rating !== undefined, {
      error: "Change the state, the rating or both.",
    }),
  entry.extend({ kind: z.literal("remove") }),
]);

async function describeChange(
  transaction: Transaction,
  userId: string,
  change: z.output<typeof libraryChange>,
): Promise<{ change: AssistantChange; summary: ProposalSummary }> {
  if (change.kind === "add") {
    const [work] = await selectWorks(transaction, [change.workId]);

    if (!work) throw new NotFoundError();

    return {
      change,
      summary: {
        kind: "add",
        title: work.title,
        authors: work.authors,
        state: "wishlist",
        rating: null,
      },
    };
  }

  const current = await readLibraryEntry(transaction, userId, change.id);
  const { title, authors } = current.work;

  nextRevision(current.revision, change.expectedRevision);

  if (change.kind === "remove") {
    const { state, rating } = current;

    return {
      change,
      summary: { kind: "remove", title, authors, state, rating },
    };
  }

  const { state = current.state, rating = current.rating } = change;
  const changesState = state !== current.state;
  const changesRating = rating !== current.rating;

  if (!changesState && !changesRating) throw new ConflictError();

  return {
    change: { ...change, state, rating },
    summary: {
      kind: "update",
      title,
      authors,
      state: changesState ? state : undefined,
      rating: changesRating ? rating : undefined,
    },
  };
}

export const proposeLibraryChange = defineTool({
  name: "proposeLibraryChange",
  description:
    "Prepare an addition, an update or a removal that the reader explicitly requested, for their review. Updates and removals need the revision you read.",
  input: z.object({ change: libraryChange }),
  proposes: true,
  prepare: async (run, { change }) => {
    if (
      change.kind !== "add" &&
      run.entries.get(change.id) !== change.expectedRevision
    ) {
      throw new ConflictError();
    }

    return change;
  },
  apply: async (transaction, run, requested) => {
    const proposal = await describeChange(transaction, run.actor.id, requested);

    await insertAction(transaction, { runId: run.id, ...proposal });

    return { outcome: "proposed", change: proposal.summary };
  },
});
