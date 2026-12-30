export function followSignal(signal: AbortSignal) {
  const controller = new AbortController();

  signal.throwIfAborted();
  signal.addEventListener("abort", () => controller.abort(signal.reason), {
    once: true,
  });

  return controller;
}
