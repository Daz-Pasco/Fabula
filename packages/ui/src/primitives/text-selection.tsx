import { createController } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import {
  type TextSelectionController,
  textSelection,
} from "../behaviors/text-selection";

export type { SelectedText } from "../behaviors/text-selection";

export const createTextSelectionController = () =>
  createController<TextSelectionController>();

export const { Root: TextSelection } = createParts(textSelection, {
  root: "div",
});
