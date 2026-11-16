import { createRouterClient } from "@orpc/server";
import { assistantRouter } from "./modules/assistant";
import { catalogRouter } from "./modules/catalog";
import { communityRouter } from "./modules/community";
import { identityRouter } from "./modules/identity";
import { libraryRouter } from "./modules/library";
import { preferencesRouter } from "./modules/preferences";
import { readerRouter } from "./modules/reader";
import { recommendationsRouter } from "./modules/recommendations";
import { assembleRouter } from "./platform/procedures";

export const appRouter = assembleRouter({
  identity: identityRouter,
  catalog: catalogRouter,
  library: libraryRouter,
  preferences: preferencesRouter,
  recommendations: recommendationsRouter,
  community: communityRouter,
  assistant: assistantRouter,
  reader: readerRouter,
});

export function createServerRpcClient(getRequest: () => Request) {
  return createRouterClient(appRouter, {
    context: () => ({ request: getRequest() }),
  });
}
