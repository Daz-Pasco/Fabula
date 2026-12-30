import type { Answer } from "@fabula/contracts/reader/companion";
import { hasCode } from "../../../shared/rpc-error";

export function describeAnswer({ status }: Answer, avoidSpoilers: boolean) {
  switch (status) {
    case "insufficient":
      return avoidSpoilers
        ? "I can’t find this in what you’ve read so far. If it comes later, I won’t spoil it."
        : "I can’t find this in the book.";
    case "passages":
      return "The assistant is unavailable right now. You can read the related passages.";
    case "answered":
      return null;
  }
}

export function describeError(error: Error, isOnline: boolean) {
  if (error.name === "AbortError") return "Stopped.";
  if (hasCode(error, "TOO_MANY_REQUESTS")) {
    return "Question limit reached. Try again later.";
  }
  if (hasCode(error, "SERVICE_UNAVAILABLE")) {
    return "The assistant is temporarily unavailable. Try again later.";
  }

  return isOnline
    ? "Could not read the passages. Try again."
    : "You are offline. Questions need a connection.";
}
