import { createParts } from "@ui-sdk/react/primitive";
import { pageEdges } from "../behaviors/page-edges";

export const { Root: PageEdges } = createParts(pageEdges, { root: "div" });
