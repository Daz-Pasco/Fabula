import type { Voice } from "@fabula/contracts/reader";
import { describeFailure } from "@fabula/db/errors";
import { getReaderEnvironment } from "@fabula/env/reader";
import { UnavailableError } from "../platform/failures";

export const maxSpokenLength = 240;

const audioType = "audio/wav";
const maxAudioBytes = 4_000_000;

function unavailable(reason: string | number) {
  console.error("speech", reason);
  return new UnavailableError();
}

export async function synthesize(
  request: { voice: Voice; text: string },
  signal: AbortSignal,
) {
  const { FABULA_SPEECH_URL: url } = getReaderEnvironment();

  if (!url) throw new UnavailableError();

  try {
    const response = await fetch(new URL("/speak", url), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      redirect: "error",
      signal,
    });
    const size = Number(response.headers.get("content-length"));
    const isAudio =
      response.ok &&
      response.headers.get("content-type") === audioType &&
      size > 0 &&
      size <= maxAudioBytes;

    if (!isAudio) {
      await response.body?.cancel();
      if (response.status === 422) return null;
      throw unavailable(response.status);
    }

    return new File([await response.arrayBuffer()], "speech.wav", {
      type: audioType,
    });
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof UnavailableError) throw error;
    throw unavailable(describeFailure(error));
  }
}
