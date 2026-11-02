import { z } from "zod";
import { environmentReader } from "./read";

export const getDatabaseEnvironment = environmentReader(
  z.object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  }),
);
