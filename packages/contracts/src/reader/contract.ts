import { oc } from "@orpc/contract";
import { z } from "zod";
import { pageInput, paginated } from "../shared/pagination";
import { operationId, revision } from "../shared/writes";
import { answerSchema, questionSchema } from "./companion";
import { documentsContract } from "./documents";
import { editionsPerCheck, noteLength, queryLength } from "./limits";
import { outlineSchema } from "./outline";
import { bookmarkSchema, positionSchema, recentBookSchema } from "./reading";
import { readerSettingsSchema } from "./settings";
import { spokenPassageSchema, voices } from "./speech";
import { textPointSchema, textRangeSchema } from "./text";

export {
  documentSchema,
  documentTitle,
  maxDocuments,
  maxUploadBytes,
  type PersonalDocument,
} from "./documents";
export { type SpokenPassage, type Voice, voices } from "./speech";

const textId = z.string().min(1);

const sourceSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("catalog"),
    editionId: z.string(),
    workId: z.string(),
  }),
  z.object({ kind: z.literal("personal"), documentId: z.string() }),
]);

const readableTextSchema = z.object({
  id: textId,
  digest: z.string(),
  textDigest: z.string(),
  source: sourceSchema,
  title: z.string(),
  authors: z.array(z.string()),
  outline: outlineSchema,
});

export type ReadableText = z.infer<typeof readableTextSchema>;

const searchResultSchema = z.object({
  matches: z.array(
    z.object({
      range: textRangeSchema,
      excerpt: z.object({
        before: z.string(),
        found: z.string(),
        after: z.string(),
      }),
    }),
  ),
  isPartial: z.boolean(),
});

export type SearchResult = z.infer<typeof searchResultSchema>;

export const positionUpdateSchema = z.object({
  operationId,
  expectedRevision: revision.nullable(),
  at: textPointSchema,
});

export type PositionUpdate = z.infer<typeof positionUpdateSchema>;

const version = z.object({ textId, digest: readableTextSchema.shape.digest });
export type TextVersion = z.infer<typeof version>;

const bookmarkCreation = version.extend({ range: textRangeSchema });
const bookmarkRemoval = z.object({
  id: z.uuid(),
  expectedRevision: revision,
});
const noteUpdate = bookmarkRemoval.extend({
  note: z.string().trim().max(noteLength),
});

export type BookmarkCreation = z.infer<typeof bookmarkCreation>;
export type BookmarkRemoval = z.infer<typeof bookmarkRemoval>;
export type NoteUpdate = z.infer<typeof noteUpdate>;

const passageToSpeak = version
  .extend({
    voice: z.enum(voices),
    from: textPointSchema,
    end: z.int().nonnegative().optional(),
  })
  .refine(({ from, end }) => end === undefined || from.offset <= end);

export type PassageToSpeak = z.infer<typeof passageToSpeak>;

const ofText = oc.errors({ NOT_FOUND: {} }).input(z.object({ textId }));
const change = oc.errors({ NOT_FOUND: {}, CONFLICT: {} });
const ofVersion = oc.errors({ NOT_FOUND: {}, TEXT_VERSION_CHANGED: {} });

export const readerContract = {
  documents: documentsContract,
  available: oc
    .input(z.object({ editionIds: z.array(z.string()).max(editionsPerCheck) }))
    .output(z.array(z.object({ editionId: z.string(), textId }))),
  recent: oc.input(pageInput).output(paginated(recentBookSchema)),
  text: ofText.output(readableTextSchema),
  section: ofVersion
    .input(version.extend({ section: z.int().nonnegative() }))
    .output(z.string()),
  search: ofVersion
    .errors({ TOO_MANY_REQUESTS: {} })
    .input(
      version.extend({
        query: z.string().trim().min(queryLength.min).max(queryLength.max),
      }),
    )
    .output(searchResultSchema),
  position: ofText.output(positionSchema.nullable()),
  savePosition: ofVersion
    .errors({ CONFLICT: {} })
    .input(positionUpdateSchema.extend(version.shape))
    .output(positionSchema),
  bookmarks: {
    list: ofText.output(z.array(bookmarkSchema)),
    create: ofVersion
      .errors({ CONFLICT: {} })
      .input(bookmarkCreation.extend({ operationId }))
      .output(bookmarkSchema),
    editNote: change
      .input(noteUpdate.extend({ operationId }))
      .output(bookmarkSchema),
    remove: change
      .input(bookmarkRemoval.extend({ operationId }))
      .output(z.null()),
  },
  settings: oc.output(readerSettingsSchema),
  saveSettings: oc.input(readerSettingsSchema).output(readerSettingsSchema),
  ask: ofVersion
    .errors({ TOO_MANY_REQUESTS: {}, SERVICE_UNAVAILABLE: {} })
    .input(questionSchema.extend(version.shape))
    .output(answerSchema),
  speak: ofVersion
    .errors({ TOO_MANY_REQUESTS: {}, SERVICE_UNAVAILABLE: {} })
    .input(passageToSpeak)
    .output(spokenPassageSchema.nullable()),
};
