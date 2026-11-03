import { assistantContract } from "./assistant/contract";
import { catalogContract } from "./catalog/contract";
import { communityContract } from "./community/contract";
import { identityContract } from "./identity/contract";
import { libraryContract } from "./library/contract";
import { preferencesContract } from "./preferences/contract";
import { readerContract } from "./reader/contract";
import { recommendationsContract } from "./recommendations/contract";

export const appContract = {
  identity: identityContract,
  catalog: catalogContract,
  library: libraryContract,
  preferences: preferencesContract,
  recommendations: recommendationsContract,
  community: communityContract,
  assistant: assistantContract,
  reader: readerContract,
};

export type AppContract = typeof appContract;
