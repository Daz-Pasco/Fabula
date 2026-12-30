import { createParts } from "@ui-sdk/react/primitive";
import { scatterItem } from "../behaviors/scatter-item";

export const { Root: ScatterItem } = createParts(scatterItem, { root: "div" });
