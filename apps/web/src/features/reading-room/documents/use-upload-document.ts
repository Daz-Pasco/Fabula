import { useApp } from "../../../app/context";
import { StartOver } from "../../../shared/operation";
import { hasCode } from "../../../shared/rpc-error";
import { useOperation } from "../../../shared/use-operation";

function isSameFile(a: File, b: File) {
  return (
    a === b ||
    (a.name === b.name &&
      a.size === b.size &&
      a.lastModified === b.lastModified)
  );
}

export function useUploadDocument() {
  const { orpc } = useApp();
  const { documents } = orpc.reader;

  return useOperation({
    send: async (file: File, operationId, isRepeated) => {
      try {
        const upload = await documents.upload.call({ file, operationId });

        if (isRepeated) await documents.status.call(upload);

        return upload;
      } catch (error) {
        if (
          isRepeated &&
          (hasCode(error, "NOT_FOUND") || hasCode(error, "CONFLICT"))
        ) {
          throw new StartOver(file);
        }

        throw error;
      }
    },
    affects: documents.key(),
    isSame: isSameFile,
  });
}
