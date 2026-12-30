import { oc } from "@orpc/contract";
import { z } from "zod";

const sessionSchema = z.object({
  id: z.string(),
  expiresAt: z.iso.datetime(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.email(),
    image: z.url().nullable(),
  }),
});

export type Session = z.infer<typeof sessionSchema>;

export const identityContract = {
  status: oc.output(z.object({ googleEnabled: z.boolean() })),
  me: oc.output(sessionSchema),
};
