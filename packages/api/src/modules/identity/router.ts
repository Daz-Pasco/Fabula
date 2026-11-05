import {
  protectedProcedures,
  publicProcedures,
} from "../../platform/procedures";
import { isGoogleEnabled } from "./google";

export const identityRouter = {
  status: publicProcedures.identity.status.handler(() => ({
    googleEnabled: isGoogleEnabled(),
  })),
  me: protectedProcedures.identity.me.handler(({ context }) => context.session),
};
