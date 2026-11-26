import { Button } from "@fabula/ui/primitives/button";
import { Headphones } from "lucide-react";

export function BackToVoice({ onReturn }: { onReturn: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-9 z-10 flex animate-fade-up justify-center md:bottom-4">
      <Button
        size="sm"
        className="pointer-events-auto rounded-full shadow-lg"
        onClick={onReturn}
      >
        <Headphones aria-hidden="true" />
        Back to the voice
      </Button>
    </div>
  );
}
