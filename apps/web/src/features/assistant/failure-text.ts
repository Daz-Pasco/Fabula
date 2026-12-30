import type { RunFailureCode } from "@fabula/contracts/assistant";
import { hasCode } from "../../shared/rpc-error";

export const runFailureText: Record<RunFailureCode, string> = {
  stopped: "Response stopped.",
  expired: "The response was interrupted before it finished.",
  timeout: "The assistant ran out of time.",
  quota: "The assistant reached its request limit. Try again later.",
  unavailable: "The assistant is temporarily unavailable.",
  output_limit: "The response reached its length limit.",
  context_limit: "This request is too large. Try a narrower question.",
  tool_limit: "This request needed too many steps. Try a simpler one.",
  step_limit: "This request needed too many steps. Try a simpler one.",
};

const uncertainText =
  "Could not confirm that your message was sent. Check your connection and try again.";

const refusals = {
  CONFLICT: "A response is already on its way.",
  TOO_MANY_REQUESTS: runFailureText.quota,
  SERVICE_UNAVAILABLE: "The assistant is unavailable.",
  NOT_FOUND: "Could not send this message.",
};

function findRefusal(error: Error) {
  return Object.entries(refusals).find(([code]) => hasCode(error, code))?.[1];
}

export function isRefusal(error: Error) {
  return findRefusal(error) !== undefined;
}

export function describeRefusal(error: Error) {
  return findRefusal(error) ?? uncertainText;
}
