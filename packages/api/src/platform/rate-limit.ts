import { ratelimit } from "@orpc/ratelimit";
import { MemoryRateLimiter } from "@orpc/ratelimit/memory";
import { os } from "@orpc/server";
import { TooManyRequestsError } from "./failures";

const requests = new MemoryRateLimiter({ maxRequests: 300, window: 60_000 });

const questions = new MemoryRateLimiter({
  maxRequests: 300,
  window: 24 * 60 * 60_000,
});

export const limitRequests = os
  .$context<{ actor: { id: string } }>()
  .middleware(
    ratelimit({ limiter: requests, key: ({ context }) => context.actor.id }),
  );

export async function countSiteQuestion() {
  const { success } = await questions.limit("site");

  if (!success) throw new TooManyRequestsError();
}
