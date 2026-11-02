import { oc } from "@orpc/contract";
import { z } from "zod";
import { workSummarySchema } from "../catalog/contract";
import { operationId, revision } from "../shared/writes";

export const maxFavoriteWorks = 12;

export function sameInterests(left: string[], right: string[]) {
  const items = new Set(right);
  return (
    new Set(left).size === items.size && left.every((item) => items.has(item))
  );
}

const genres = z.array(z.string().min(1).max(80)).max(64);

export const preferencesSchema = z.object({
  genres,
  favorites: z.array(workSummarySchema),
  revision,
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const unsavedRevision = 1;

export const neverSaved = (preferences: Preferences) =>
  preferences.revision === unsavedRevision;

export const preferencesUpdateSchema = z.object({
  expectedRevision: revision,
  genres,
  favoriteWorkIds: z.array(z.string().min(1)).max(maxFavoriteWorks),
});

export type PreferencesUpdate = z.infer<typeof preferencesUpdateSchema>;

export const preferencesContract = {
  get: oc.output(preferencesSchema),
  update: oc
    .errors({ NOT_FOUND: {}, CONFLICT: {} })
    .input(preferencesUpdateSchema.extend({ operationId }))
    .output(preferencesSchema),
};
