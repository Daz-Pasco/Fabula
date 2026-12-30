import type { UnreadableReason } from "@fabula/contracts/reader/documents";

export class UnreadableDocument extends Error {
  override name = "UnreadableDocument";
  readonly reason: UnreadableReason;

  constructor(
    reason: UnreadableReason,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.reason = reason;
  }
}
