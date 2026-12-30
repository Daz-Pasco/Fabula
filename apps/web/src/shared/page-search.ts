import { z } from "zod";

export const pageSearchSchema = z.object({
  page: z.int().positive().default(1).catch(1),
});
