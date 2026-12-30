import { createController } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { type PagerController, pager } from "../behaviors/pager";

export type {
  PagerController,
  PagerDirection,
} from "../behaviors/pager";

export const createPagerController = () => createController<PagerController>();

export const { Root: Pager } = createParts(pager, { root: "div" });
