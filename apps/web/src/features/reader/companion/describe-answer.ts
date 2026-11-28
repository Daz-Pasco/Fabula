import type { Answer } from "@fabula/contracts/reader/companion";
import { hasCode } from "../../../shared/rpc-error";

export function describeAnswer(answer: Answer) {
  switch (answer.status) {
    case "insufficient":
      return "Could not find an answer in the text.";
    case "passages":
      return answer.providerAvailable
        ? "Matching passages"
        : "Answers are unavailable right now. You can read the matching passages below.";
    case "answered":
      if (
        answer.claims.some(
          ({ support, text }) => support === "unchecked" && text !== null,
        )
      ) {
        return "The quotes match the text. The explanation has not been checked against them.";
      }
      if (answer.claims.some(({ support }) => support === "unchecked")) {
        return "Only quotes are shown where the answer could not be checked.";
      }

      if (answer.claims.some(({ support }) => support === "unproven")) {
        return "Only quotes are shown where the source did not support the explanation.";
      }
      return "The explanation was checked against the quoted passages.";
  }
}

export function describeError(error: Error, isOnline: boolean) {
  if (error.name === "AbortError") return "Stopped.";
  if (hasCode(error, "TOO_MANY_REQUESTS")) {
    return "Question limit reached. Try again later.";
  }

  return isOnline
    ? "Could not read the passages. Try again."
    : "You are offline. Questions need a connection.";
}
