export class UnreadableEpub extends Error {
  override name = "UnreadableEpub";
  readonly reason: "damaged" | "too-large" | "no-text";

  constructor(
    message: string,
    options?: ErrorOptions & { reason?: UnreadableEpub["reason"] },
  ) {
    super(message, options);
    this.reason = options?.reason ?? "damaged";
  }
}
