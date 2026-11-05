import { createAuthMiddleware } from "better-auth/api";
import { refuseWiderAccess } from "./google";
import { requireNamedSession } from "./named-session";

export const checkRequest = createAuthMiddleware(async (context) => {
  switch (context.path) {
    case "/sign-in/social":
      refuseWiderAccess(context.body);
      break;
    case "/sign-out": {
      const { token } = await requireNamedSession(context);

      await context.context.internalAdapter.deleteSession(token);
      break;
    }
    case "/delete-user":
      await requireNamedSession(context);
      break;
  }
});
