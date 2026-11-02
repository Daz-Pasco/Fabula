import { z } from "zod";
import { environmentReader } from "./read";

export const getAssistantEnvironment = environmentReader(
  z.object({ FABULA_CHAT_OPENAI_API_KEY: z.string().optional() }),
);
