import type { PersonalDocument } from "@fabula/contracts/reader";

export const documentStates = {
  queued: { label: "Waiting", variant: "muted" },
  processing: { label: "Preparing…", variant: "accent" },
  ready: { label: "Ready", variant: "success" },
  failed: { label: "Not prepared", variant: "destructive" },
} as const satisfies Record<PersonalDocument["state"], object>;
