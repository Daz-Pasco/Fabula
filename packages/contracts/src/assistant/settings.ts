import { z } from "zod";

export const assistantColors = [
  "blue",
  "violet",
  "pink",
  "red",
  "orange",
  "green",
  "teal",
  "graphite",
] as const;

export const assistantFaces = [
  "smile",
  "calm",
  "curious",
  "wink",
  "sleepy",
  "glasses",
] as const;

export const assistantTones = [
  "friendly",
  "direct",
  "literary",
  "playful",
] as const;

export const answerLengths = ["short", "balanced", "detailed"] as const;

export const assistantNameLength = 20;
export const readerNameLength = 40;
export const wishesLength = 500;

export const assistantSettingsSchema = z.object({
  name: z.string().trim().min(1).max(assistantNameLength),
  color: z.enum(assistantColors),
  face: z.enum(assistantFaces),
  tone: z.enum(assistantTones),
  length: z.enum(answerLengths),
  avoidSpoilers: z.boolean(),
  readerName: z.string().trim().max(readerNameLength),
  wishes: z.string().trim().max(wishesLength),
});

export type AssistantSettings = z.infer<typeof assistantSettingsSchema>;

const settingNames = assistantSettingsSchema.keyof().options;

export const sameAssistantSettings = (
  left: AssistantSettings,
  right: AssistantSettings,
) => settingNames.every((name) => left[name] === right[name]);

export const assistantSettingsUpdateSchema = z.object({
  expected: assistantSettingsSchema,
  settings: assistantSettingsSchema,
});

export type AssistantSettingsUpdate = z.infer<
  typeof assistantSettingsUpdateSchema
>;

export const defaultAssistantSettings: AssistantSettings = {
  name: "Fabula",
  color: "blue",
  face: "smile",
  tone: "friendly",
  length: "short",
  avoidSpoilers: true,
  readerName: "",
  wishes: "",
};
