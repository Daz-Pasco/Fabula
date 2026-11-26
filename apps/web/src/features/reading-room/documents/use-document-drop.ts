import { maxUploadBytes } from "@fabula/contracts/reader";
import type { FileInput } from "@fabula/ui/components/file-input";
import { toast } from "@fabula/ui/primitives/toaster";
import type { ComponentProps } from "react";
import { useState } from "react";
import { useOnline } from "../../../shared/use-online";
import {
  acceptedFiles,
  describeRejection,
  describeUploadFailure,
  isRefused,
} from "./upload-problem";
import { useUploadDocument } from "./use-upload-document";

export function useDocumentDrop(onUploaded: () => void) {
  const upload = useUploadDocument();
  const isOnline = useOnline();
  const [file, setFile] = useState<File | null>(null);
  const [rejection, setRejection] = useState<string | null>(null);
  const { isPending, isFailed, error } = upload;

  function send(chosen: File) {
    upload.run(chosen, {
      onSaved: () => {
        setFile(null);
        toast.success("Document uploaded");
        onUploaded();
      },
    });
  }

  const input = {
    accept: acceptedFiles,
    minSize: 1,
    maxSize: maxUploadBytes,
    value: file ? [file] : [],
    onValueChange: ([chosen], details) => {
      if (isPending || !chosen) {
        details.cancel();
        return;
      }
      setRejection(null);
      setFile(chosen);
      send(chosen);
    },
    onReject: ([rejected]) => {
      if (rejected && !isPending) setRejection(describeRejection(rejected));
    },
  } satisfies ComponentProps<typeof FileInput>;

  return {
    input,
    isPending,
    fileName: file?.name,
    problem:
      rejection ?? (isFailed ? describeUploadFailure(error, isOnline) : null),
    retry:
      file && isFailed && !rejection && !isRefused(error)
        ? () => send(file)
        : null,
  };
}

export type DocumentDrop = ReturnType<typeof useDocumentDrop>;
