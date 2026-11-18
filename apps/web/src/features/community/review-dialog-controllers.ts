import type { OwnReview } from "@fabula/contracts/community";
import { createDialogController } from "@fabula/ui/primitives/dialog";

export interface ReviewedBook {
  workId: string;
  title: string;
  review: OwnReview | null;
}

const createReviewDialogController = () =>
  createDialogController<ReviewedBook>();

export type ReviewDialogController = ReturnType<
  typeof createReviewDialogController
>;

export const createReviewDialogControllers = () => ({
  write: createReviewDialogController(),
  remove: createReviewDialogController(),
});

export type ReviewDialogControllers = ReturnType<
  typeof createReviewDialogControllers
>;
