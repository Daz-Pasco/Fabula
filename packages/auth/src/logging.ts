import { describeFailure } from "@fabula/db/errors";
import type { BetterAuthOptions } from "better-auth";

export const logger: BetterAuthOptions["logger"] = {
  log(level, message, ...details) {
    console[level](
      "auth",
      message.split(": ", 1)[0],
      ...details
        .filter((detail) => detail instanceof Error)
        .map(describeFailure),
    );
  },
};
