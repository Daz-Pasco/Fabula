import { appContract } from "@fabula/contracts";
import { implement } from "@orpc/server";
import { requireActor } from "./actor";
import type { RequestContext } from "./context";
import { refuseNul, translateFailures } from "./failures";
import { limitRequests } from "./rate-limit";

const contract = implement(appContract).$context<RequestContext>();

export const publicProcedures = contract.use(translateFailures).use(refuseNul);

export const protectedProcedures = publicProcedures
  .use(requireActor)
  .use(limitRequests);

export const assembleRouter = contract.router;
