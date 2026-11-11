import { setTimeout } from "node:timers/promises";

const ATTEMPTS = 4;
const TIMEOUT_MS = 120_000;
const MAX_BYTES = 50_000_000;

const temporary = new Set([408, 429, 500, 502, 503, 504]);

class FinalError extends Error {
  override name = "FinalError";
}

async function readBody(response: Response) {
  const chunks: Uint8Array[] = [];
  let bytes = 0;

  for await (const chunk of response.body ?? []) {
    bytes += chunk.byteLength;

    if (bytes > MAX_BYTES) throw new FinalError("The file is too large");

    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

async function attempt(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.ok) return readBody(response);

  await response.body?.cancel();

  const message = `The publisher answered ${response.status}`;

  throw temporary.has(response.status)
    ? new Error(message)
    : new FinalError(message);
}

export async function download(url: string) {
  for (let count = 1; ; count += 1) {
    try {
      return await attempt(url);
    } catch (error) {
      if (error instanceof FinalError || count === ATTEMPTS) throw error;
    }

    await setTimeout(2 ** count * 1000);
  }
}
