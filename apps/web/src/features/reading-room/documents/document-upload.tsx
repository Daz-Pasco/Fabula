import { FileInputTrigger } from "@fabula/ui/components/file-input";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { FileUp, Plus } from "lucide-react";
import type { DocumentDrop } from "./use-document-drop";

export function UploadButton({ isPending }: Pick<DocumentDrop, "isPending">) {
  return (
    <FileInputTrigger
      variant="default"
      size="default"
      aria-disabled={isPending || undefined}
      onClick={(event) => {
        if (isPending) event.preventDefault();
      }}
    >
      <Plus aria-hidden="true" />
      <Swap
        state={isPending ? "pending" : "ready"}
        options={{ ready: "Add document", pending: "Uploading…" }}
      />
    </FileInputTrigger>
  );
}

export function UploadStatus({
  isPending,
  fileName,
  problem,
  retry,
}: DocumentDrop) {
  if (!isPending && !problem) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        {fileName ? (
          <p className="truncate text-sm font-medium">{fileName}</p>
        ) : null}
        {problem ? (
          <p role="alert" className="text-xs text-destructive">
            {problem}
          </p>
        ) : (
          <p role="status" className="text-xs text-muted-foreground">
            Uploading…
          </p>
        )}
      </div>
      {retry ? (
        <Button size="sm" onClick={retry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function NoDocuments() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
      <FileUp aria-hidden="true" className="size-5 text-muted-foreground" />
      <p className="text-sm font-medium">Drop a document here</p>
    </div>
  );
}
