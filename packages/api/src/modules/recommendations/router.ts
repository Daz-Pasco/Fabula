import { protectedProcedures } from "../../platform/procedures";
import { recommendBooks } from "./recommend";

const { recommendations } = protectedProcedures;

export const recommendationsRouter = {
  list: recommendations.list.handler(({ input, signal, context: { actor } }) =>
    recommendBooks(actor, input, signal),
  ),
};
