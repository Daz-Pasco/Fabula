import {
  TooManyRequestsError,
  UnavailableError,
} from "../../platform/failures";

const seconds = 30;

class OutOfTimeError extends UnavailableError {
  override name = "OutOfTimeError";
}

export function throwIfUnwanted(signal: AbortSignal) {
  if (!(signal.reason instanceof OutOfTimeError)) signal.throwIfAborted();
}

const running = new Map<string, AbortController>();

export async function runLatest<Result>(
  {
    kind,
    readerId,
    request,
  }: {
    kind: "search" | "ask" | "speak";
    readerId: string;
    request?: AbortSignal;
  },
  work: (signal: AbortSignal) => Promise<Result>,
) {
  if (request?.aborted) throw new UnavailableError();

  const key = `${kind} ${readerId}`;
  const controller = new AbortController();
  const { signal } = controller;
  const leave = () => controller.abort(new UnavailableError());
  const timer = setTimeout(
    () => controller.abort(new OutOfTimeError()),
    seconds * 1000,
  );

  running.get(key)?.abort(new TooManyRequestsError());
  running.set(key, controller);
  request?.addEventListener("abort", leave, { once: true });

  try {
    const result = await work(signal);

    throwIfUnwanted(signal);
    return result;
  } finally {
    clearTimeout(timer);
    request?.removeEventListener("abort", leave);
    if (running.get(key) === controller) running.delete(key);
  }
}
