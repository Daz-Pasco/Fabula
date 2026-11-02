import { z } from "zod";

export const readerThemes = ["system", "light", "sepia", "dark"] as const;
export const readerFonts = ["serif", "sans"] as const;
export const readerFlows = ["paginated", "spread", "scrolled"] as const;

export const fontSizes = { min: 12, max: 28, default: 18 } as const;
export const lineHeights = { min: 1.2, max: 2.2, default: 1.6 } as const;

export const readerSettingsSchema = z.object({
  theme: z.enum(readerThemes),
  font: z.enum(readerFonts),
  fontSize: z.int().min(fontSizes.min).max(fontSizes.max),
  lineHeight: z.number().min(lineHeights.min).max(lineHeights.max),
  flow: z.enum(readerFlows),
});

export type ReaderSettings = z.infer<typeof readerSettingsSchema>;

export const defaultReaderSettings: ReaderSettings = {
  theme: "system",
  font: "serif",
  fontSize: fontSizes.default,
  lineHeight: lineHeights.default,
  flow: "spread",
};
