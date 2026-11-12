import { createOpenaiDecider } from "@tanstack/ai-openai";
import type { RequestGuard } from "./guarded-fetch";
import { connectModel, model } from "./luna";

export function createDecider(guard: RequestGuard) {
  const { key, options } = connectModel(guard);

  return createOpenaiDecider(model, key, options);
}
