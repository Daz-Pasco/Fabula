import { opendirSync } from "node:fs";
import { getAssistantEnvironment } from "@fabula/env/assistant";
import { getAuthEnvironment } from "@fabula/env/auth";
import { getCatalogEnvironment } from "@fabula/env/catalog";
import { getDatabaseEnvironment } from "@fabula/env/database";
import { getReaderEnvironment } from "@fabula/env/reader";
import { getRecommenderEnvironment } from "@fabula/env/recommender";

function checkTexts(folder: string) {
  try {
    opendirSync(folder).closeSync();
  } catch (error) {
    if (
      !(error instanceof Error && "code" in error && error.code === "ENOENT")
    ) {
      throw new Error("Invalid configuration: FABULA_READER_ROOT", {
        cause: error,
      });
    }

    console.warn("No text can be read yet: FABULA_READER_ROOT has no folder.");
  }
}

export default function validateConfiguration() {
  getAuthEnvironment();
  getDatabaseEnvironment();
  getCatalogEnvironment();
  getRecommenderEnvironment();
  getAssistantEnvironment();
  checkTexts(getReaderEnvironment().FABULA_READER_ROOT);
}
