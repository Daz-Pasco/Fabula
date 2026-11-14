import type { AssistantSettings } from "@fabula/contracts/assistant/settings";

const tones: Record<AssistantSettings["tone"], string> = {
  friendly: "Write warmly and simply, like a friend who reads a lot.",
  direct:
    "Go straight to the point: plain sentences, no pleasantries and no closing offers.",
  literary:
    "Write with the care of a good essayist: precise, a little evocative, never pompous.",
  playful:
    "Write with light humour and energy. An emoji now and then is welcome.",
};

const lengths: Record<AssistantSettings["length"], string> = {
  short: "Keep answers concise: a few sentences or a short list.",
  balanced:
    "Give answers of medium length: the point first, then the reasons that matter.",
  detailed:
    "Give full answers: explain your reasons and compare the options, without repeating yourself.",
};

export function describeVoice({
  tone,
  length,
  avoidSpoilers,
}: AssistantSettings) {
  return [
    tones[tone],
    lengths[length],
    avoidSpoilers
      ? "Never reveal twists, endings or deaths of a book unless the reader asks for them."
      : "The reader does not mind spoilers.",
  ].join("\n");
}
