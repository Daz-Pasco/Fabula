import { oc } from "@orpc/contract";
import { z } from "zod";
import { workSummarySchema } from "../catalog/contract";
import { pageInput, paginated } from "../shared/pagination";
import { operationId, revision } from "../shared/writes";

export const readingStates = [
  "wishlist",
  "reading",
  "completed",
  "abandoned",
] as const;

const readingState = z.enum(readingStates);
const rating = z.number().int().min(1).max(5).nullable();
const entryId = z.object({ id: z.uuid() });

export const libraryEntrySchema = entryId.extend({
  state: readingState,
  rating,
  revision,
  updatedAt: z.iso.datetime(),
  work: workSummarySchema,
});

export type LibraryEntry = z.infer<typeof libraryEntrySchema>;

export const libraryListInput = pageInput.extend({
  state: readingState.nullable().default(null),
  sort: z.enum(["updatedAt", "title", "rating", "state"]).default("updatedAt"),
  desc: z.boolean().default(true),
});

export type LibraryListInput = z.output<typeof libraryListInput>;

const removal = entryId.extend({ expectedRevision: revision });
const update = removal.extend({ state: readingState, rating });

export type LibraryUpdate = z.infer<typeof update>;
export type LibraryRemoval = z.infer<typeof removal>;

const change = oc.errors({ NOT_FOUND: {}, CONFLICT: {} });

export const libraryContract = {
  list: oc.input(libraryListInput).output(paginated(libraryEntrySchema)),
  detail: oc
    .errors({ NOT_FOUND: {} })
    .input(entryId)
    .output(libraryEntrySchema),
  membership: oc
    .input(z.object({ workIds: z.array(z.string()).max(100) }))
    .output(z.array(z.string())),
  add: change
    .input(z.object({ workId: z.string().min(1), operationId }))
    .output(libraryEntrySchema),
  update: change
    .input(update.extend({ operationId }))
    .output(libraryEntrySchema),
  remove: change.input(removal.extend({ operationId })).output(z.null()),
};
