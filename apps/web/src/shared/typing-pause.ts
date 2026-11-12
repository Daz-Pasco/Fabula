export async function typingPause(signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 180));
  signal.throwIfAborted();
}
