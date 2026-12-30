import { createOpenaiChat } from "@tanstack/ai-openai";
import type { RequestGuard } from "./guarded-fetch";
import { connectModel, model } from "./luna";

export function createChatAdapter(guard: RequestGuard) {
  const { key, options } = connectModel(guard);

  return createOpenaiChat(model, key, options);
}
