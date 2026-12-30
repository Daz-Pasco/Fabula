import { ownReviewSchema, readerSchema } from "@fabula/contracts/community";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { z } from "zod";
import { NotFoundError } from "../../platform/failures";
import { runOperation } from "../../platform/operations";
import { protectedProcedures } from "../../platform/procedures";
import { addFriend, listFriends, removeFriend } from "./friends";
import { reportReview, voteReview } from "./judge-review";
import { listReviews, listReviewsOf } from "./list-reviews";
import { selectReader, selectReadersByName } from "./queries/readers";
import { toReader } from "./relation";
import { removeReview } from "./remove-review";
import { readOwnReview } from "./review";
import { saveReview } from "./save-review";

const { community } = protectedProcedures;
const { friends, reviews } = community;

const { relation } = readerSchema.shape;

export const communityRouter = {
  find: community.find.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(async (transaction) => {
      const rows = await selectReadersByName(transaction, actor.id, input.name);

      return rows.map((row) => toReader(row, actor.id));
    }, snapshot),
  ),
  reader: community.reader.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(async (transaction) => {
      const row = await selectReader(transaction, actor.id, input.readerId);

      if (!row) throw new NotFoundError();

      return toReader(row, actor.id);
    }, snapshot),
  ),
  friends: {
    list: friends.list.handler(({ input, context: { actor } }) =>
      getDatabase().transaction(
        (transaction) => listFriends(transaction, actor.id, input),
        snapshot,
      ),
    ),
    add: friends.add.handler(({ input, path, context: { actor } }) =>
      runOperation({ actor, path, input, result: relation }, (transaction) =>
        addFriend(transaction, actor.id, input.readerId),
      ),
    ),
    remove: friends.remove.handler(({ input, path, context: { actor } }) =>
      runOperation({ actor, path, input, result: relation }, (transaction) =>
        removeFriend(transaction, actor.id, input.readerId),
      ),
    ),
  },
  reviews: {
    list: reviews.list.handler(({ input, context: { actor } }) =>
      getDatabase().transaction(
        (transaction) => listReviews(transaction, actor.id, input),
        snapshot,
      ),
    ),
    mine: reviews.mine.handler(({ input, context: { actor } }) =>
      getDatabase().transaction(
        (transaction) => readOwnReview(transaction, actor.id, input.workId),
        snapshot,
      ),
    ),
    ofReader: reviews.ofReader.handler(({ input, context: { actor } }) =>
      getDatabase().transaction(
        (transaction) => listReviewsOf(transaction, actor.id, input),
        snapshot,
      ),
    ),
    save: reviews.save.handler(({ input, path, context: { actor } }) =>
      runOperation(
        { actor, path, input, result: ownReviewSchema },
        (transaction) => {
          const { operationId: _, ...change } = input;

          return saveReview(transaction, actor.id, change);
        },
      ),
    ),
    remove: reviews.remove.handler(({ input, path, context: { actor } }) =>
      runOperation({ actor, path, input, result: z.null() }, (transaction) =>
        removeReview(transaction, actor.id, input),
      ),
    ),
    vote: reviews.vote.handler(({ input, path, context: { actor } }) =>
      runOperation({ actor, path, input, result: z.null() }, (transaction) =>
        voteReview(transaction, actor.id, input),
      ),
    ),
    report: reviews.report.handler(({ input, path, context: { actor } }) =>
      runOperation({ actor, path, input, result: z.null() }, (transaction) =>
        reportReview(transaction, actor.id, input),
      ),
    ),
  },
};
