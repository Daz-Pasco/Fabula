import { oc } from "@orpc/contract";
import { z } from "zod";
import { workSummarySchema } from "../catalog/contract";
import { pageInput, paginated } from "../shared/pagination";
import { operationId, revision } from "../shared/writes";

const profileSchema = z.object({ id: z.string().min(1), name: z.string() });

const relationSchema = z.enum(["self", "none", "sent", "received", "friends"]);

export const readerSchema = profileSchema.extend({
  relation: relationSchema,
  since: z.iso.datetime(),
});

export type Reader = z.infer<typeof readerSchema>;

export const reviewStates = ["completed", "abandoned"] as const;

export const reviewBodyLength = 5_000;

export const reviewDraftSchema = z.object({
  rating: z.int().min(1).max(5),
  state: z.enum(reviewStates),
  body: z.string().trim().min(1).max(reviewBodyLength),
  hasSpoilers: z.boolean(),
});

export type ReviewDraft = z.infer<typeof reviewDraftSchema>;

const reviewId = z.object({ id: z.uuid() });

const reviewSchema = reviewId.extend({
  ...reviewDraftSchema.shape,
  useful: z.int().nonnegative(),
  isEdited: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const ownReviewSchema = reviewSchema.extend({
  revision,
  isHidden: z.boolean(),
});

export type OwnReview = z.infer<typeof ownReviewSchema>;

const otherReviewSchema = reviewSchema.extend({
  author: profileSchema.extend({ isFriend: z.boolean() }),
  isUsefulToMe: z.boolean(),
});

export type OtherReview = z.infer<typeof otherReviewSchema>;

const bookReviewSchema = otherReviewSchema.extend({
  isAlike: z.boolean(),
});

export type BookReview = z.infer<typeof bookReviewSchema>;

const profileReviewSchema = otherReviewSchema.extend({
  work: workSummarySchema,
});

const reviewListInput = pageInput.extend({
  workId: z.string().min(1),
  audience: z.enum(["all", "friends"]).default("all"),
  sort: z.enum(["relevant", "recent"]).default("relevant"),
});

export type ReviewListInput = z.output<typeof reviewListInput>;

const reviewSave = reviewDraftSchema.extend({
  workId: z.string().min(1),
  expectedRevision: revision.nullable(),
});

export type ReviewSave = z.infer<typeof reviewSave>;

const reviewRemoval = reviewId.extend({ expectedRevision: revision });

export type ReviewRemoval = z.infer<typeof reviewRemoval>;

const readerInput = z.object({ readerId: z.string().min(1) });
const friendInput = readerInput.extend({ operationId });

export const communityContract = {
  find: oc
    .input(z.object({ name: z.string().trim().min(1).max(200) }))
    .output(z.array(readerSchema)),
  reader: oc.errors({ NOT_FOUND: {} }).input(readerInput).output(readerSchema),
  friends: {
    list: oc.input(pageInput).output(paginated(readerSchema)),
    add: oc
      .errors({ NOT_FOUND: {}, CONFLICT: {} })
      .input(friendInput)
      .output(relationSchema),
    remove: oc
      .errors({ NOT_FOUND: {} })
      .input(friendInput)
      .output(relationSchema),
  },
  reviews: {
    list: oc.input(reviewListInput).output(
      paginated(bookReviewSchema).extend({
        average: z.number().min(1).max(5).nullable(),
        count: z.int().nonnegative(),
      }),
    ),
    mine: oc
      .input(z.object({ workId: z.string().min(1) }))
      .output(ownReviewSchema.nullable()),
    ofReader: oc
      .errors({ NOT_FOUND: {} })
      .input(pageInput.extend(readerInput.shape))
      .output(paginated(profileReviewSchema)),
    save: oc
      .errors({ NOT_FOUND: {}, CONFLICT: {} })
      .input(reviewSave.extend({ operationId }))
      .output(ownReviewSchema),
    remove: oc
      .errors({ NOT_FOUND: {}, CONFLICT: {} })
      .input(reviewRemoval.extend({ operationId }))
      .output(z.null()),
    vote: oc
      .errors({ NOT_FOUND: {} })
      .input(reviewId.extend({ isUseful: z.boolean(), operationId }))
      .output(z.null()),
    report: oc
      .errors({ NOT_FOUND: {} })
      .input(reviewId.extend({ operationId }))
      .output(z.null()),
  },
};
