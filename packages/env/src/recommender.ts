import { z } from "zod";
import { environmentReader } from "./read";

export const getRecommenderEnvironment = environmentReader(
  z.object({
    RECOMMENDER_URL: z.url({ protocol: /^https?$/ }),
    RECOMMENDER_SECRET: z.string().regex(/^[\x21-\x7e]{32,}$/),
    RECOMMENDER_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .positive()
      .max(10_000)
      .default(2_000),
  }),
);
