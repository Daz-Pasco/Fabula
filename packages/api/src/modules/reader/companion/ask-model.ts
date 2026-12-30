import { chat } from "@tanstack/ai";
import type { z } from "zod";
import { createChatAdapter } from "../../../integrations/claude/chat";
import { followSignal } from "../../../integrations/claude/follow-signal";
import type { RequestGuard } from "../../../integrations/claude/guarded-fetch";
import { UnavailableError } from "../../../platform/failures";
import { limits } from "./limits";

const guard: RequestGuard = {
  maxBytes: limits.requestBytes,
  fail: (code) => {
    throw new UnavailableError(code);
  },
};

interface ModelRequest<Schema extends z.ZodType> {
  instructions: string[];
  data: object;
  schema: Schema;
  reasoning: "off" | "low" | "medium";
  signal: AbortSignal;
}

export async function askModel<Schema extends z.ZodType>({
  instructions,
  data,
  schema,
  reasoning,
  signal,
}: ModelRequest<Schema>) {
  return chat({
    adapter: createChatAdapter(guard),
    abortController: followSignal(signal),
    threadId: crypto.randomUUID(),
    systemPrompts: instructions,
    messages: [{ role: "user", content: JSON.stringify(data) }],
    outputSchema: schema,
    reasoning: { level: reasoning },
    modelOptions: { max_tokens: limits.outputTokens },
    debug: false,
  });
}
