import type { DocumentFailure } from "@fabula/contracts/reader/documents";

export interface Preparation {
  state: "queued" | "processing" | "ready" | "failed";
  attemptId: string | null;
  failure: DocumentFailure | null;
}

export type Step =
  | { kind: "claim"; attemptId: string }
  | { kind: "publish"; attemptId: string }
  | { kind: "refuse"; attemptId: string; failure: DocumentFailure }
  | { kind: "release"; attemptId: string }
  | { kind: "giveUp"; failure: DocumentFailure };

export function advance(
  current: Pick<Preparation, "state" | "attemptId">,
  step: Step,
): Preparation | undefined {
  if (current.state === "ready" || current.state === "failed") return;

  if (step.kind === "claim") {
    return { state: "processing", attemptId: step.attemptId, failure: null };
  }
  if (step.kind === "giveUp") {
    return { state: "failed", attemptId: null, failure: step.failure };
  }
  if (current.attemptId !== step.attemptId) return;

  switch (step.kind) {
    case "publish":
      return { state: "ready", attemptId: null, failure: null };
    case "refuse":
      return { state: "failed", attemptId: null, failure: step.failure };
    case "release":
      return { state: "queued", attemptId: null, failure: null };
  }
}
