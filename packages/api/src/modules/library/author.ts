import type { interactionOrigin } from "@fabula/db/schema";

export interface Author {
  userId: string;
  origin: (typeof interactionOrigin.enumValues)[number];
}
