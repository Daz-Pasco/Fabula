import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    theme: {
      text: ["2xs", "metric", "title", "section", "meta", "label", "action"],
    },
  },
});
