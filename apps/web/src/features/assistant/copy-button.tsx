import { Swap } from "@fabula/ui/components/swap";
import { Button, type ButtonProps } from "@fabula/ui/primitives/button";
import { toast } from "@fabula/ui/primitives/toaster";
import { Check, Copy } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

const confirmationTime = 1_600;

export function CopyButton({
  text,
  label,
  copiedLabel,
  size,
  options = {
    ready: <Copy aria-hidden="true" />,
    copied: <Check aria-hidden="true" className="text-status-success" />,
  },
}: {
  text: string;
  label: string;
  copiedLabel: string;
  size: ButtonProps["size"];
  options?: Record<"ready" | "copied", ReactNode>;
}) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;

    const timer = setTimeout(() => setIsCopied(false), confirmationTime);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return (
    <Button
      variant="muted"
      size={size}
      aria-label={isCopied ? copiedLabel : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setIsCopied(true);
        } catch {
          toast.error("Could not copy. Try again.");
        }
      }}
    >
      <Swap state={isCopied ? "copied" : "ready"} options={options} />
    </Button>
  );
}
