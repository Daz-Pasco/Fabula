import { z } from "zod";
import { boundRequest } from "./bounded-request";

type ModelFailure = "context_limit" | "quota" | "unavailable";

export interface RequestGuard {
  maxBytes: number;
  reserve?: () => Promise<void>;
  fail: (code: ModelFailure) => never;
}

const refusalSchema = z.object({
  error: z.object({
    code: z.enum([
      "context_length_exceeded",
      "insufficient_quota",
      "invalid_api_key",
      "model_not_found",
      "rate_limit_exceeded",
    ]),
  }),
});

async function readRefusal(response: Response): Promise<ModelFailure> {
  const refusal = refusalSchema.safeParse(
    await response.json().catch(() => null),
  );
  const code = refusal.data?.error.code;

  console.error("openai", response.status, code ?? "unknown code");

  if (code === "context_length_exceeded") return "context_limit";

  return response.status === 429 ? "quota" : "unavailable";
}

export function guardedFetch({
  maxBytes,
  reserve,
  fail,
}: RequestGuard): typeof fetch {
  return async (input, init) => {
    if (typeof init?.body !== "string") return fail("unavailable");

    const body = boundRequest(init.body, maxBytes);

    if (!body) return fail("context_limit");

    await reserve?.();

    const response = await fetch(input, { ...init, body, redirect: "error" });

    return response.ok ? response : fail(await readRefusal(response));
  };
}
