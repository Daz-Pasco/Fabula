import { z } from "zod";
import { boundRequest } from "./bounded-request";

type ModelFailure = "context_limit" | "quota" | "unavailable";

export interface RequestGuard {
  maxBytes: number;
  reserve?: () => Promise<void>;
  fail: (code: ModelFailure) => never;
}

const refusalSchema = z.object({
  error: z.object({ type: z.string(), message: z.string() }),
});

const spent = /credit balance|usage limits/i;

async function readRefusal(response: Response): Promise<ModelFailure> {
  const refusal = refusalSchema.safeParse(
    await response.json().catch(() => null),
  );
  const { type = "unknown type", message = "" } = refusal.data?.error ?? {};
  const isSpent = spent.test(message);

  console.error("claude", response.status, isSpent ? "spent" : type);

  if (response.status === 413) return "context_limit";

  return isSpent || response.status === 429 ? "quota" : "unavailable";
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
