import type { Edition } from "@fabula/contracts/catalog";
import { ProgressFill } from "@fabula/ui/components/progress-fill";
import { RollingNumber } from "@fabula/ui/components/rolling-number";
import { Swap } from "@fabula/ui/components/swap";
import { toast } from "@fabula/ui/primitives/toaster";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useMutation } from "@tanstack/react-query";
import { Check, Download } from "lucide-react";
import { useState } from "react";
import { saveFile } from "./save-file";

export function DownloadLink({
  epub: { url, bytes },
  filename,
}: {
  epub: NonNullable<Edition["epub"]>;
  filename: string;
}) {
  const [progress, setProgress] = useState(0);
  const download = useMutation({
    mutationFn: () =>
      saveFile({ url, bytes, filename, onProgress: setProgress }),
    onMutate: () => setProgress(0),
    onError: () => {
      toast.error("Could not download the book. Try again.");
    },
  });

  return (
    <a
      href={url}
      download={filename}
      aria-busy={download.isPending}
      className={buttonVariants({
        variant: "ghost",
        className: "relative isolate overflow-hidden",
      })}
      onClick={(event) => {
        event.preventDefault();
        if (!download.isPending) download.mutate();
      }}
    >
      <ProgressFill value={download.isPending ? progress : 0} />
      <Swap
        state={
          download.isPending
            ? "running"
            : download.isSuccess
              ? "saved"
              : "ready"
        }
        options={{
          ready: (
            <>
              <Download
                aria-hidden="true"
                className="transition-transform duration-200 ease-spring group-hover/button:translate-y-0.5"
              />
              Download EPUB
            </>
          ),
          running: (
            <span>
              <RollingNumber value={Math.round(progress * 100)} />%
            </span>
          ),
          saved: (
            <>
              <Check aria-hidden="true" className="text-status-success" />
              Downloaded
            </>
          ),
        }}
      />
    </a>
  );
}
