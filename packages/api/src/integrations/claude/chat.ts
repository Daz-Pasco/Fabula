import { createAnthropicChat } from "@tanstack/ai-anthropic";
import type { RequestGuard } from "./guarded-fetch";
import { connectModel, model } from "./haiku";

export function createChatAdapter(guard: RequestGuard) {
  const { key, options } = connectModel(guard);

  return createAnthropicChat(model, key, options);
}
