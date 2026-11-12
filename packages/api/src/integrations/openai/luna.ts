import { getAssistantEnvironment } from "@fabula/env/assistant";
import { guardedFetch, type RequestGuard } from "./guarded-fetch";

export const model = "gpt-6-luna";

const readKey = () => getAssistantEnvironment().FABULA_CHAT_OPENAI_API_KEY;

export function isModelAvailable() {
  return Boolean(readKey());
}

export function connectModel(guard: RequestGuard) {
  const key = readKey();

  if (!key) return guard.fail("unavailable");

  return {
    key,
    options: {
      fetch: guardedFetch(guard),
      maxRetries: 0,
    },
  };
}
