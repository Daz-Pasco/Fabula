import { recoverSession } from "../../app/session-recovery";

function keepFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function saveFile({
  url,
  bytes,
  filename,
  onProgress,
}: {
  url: string;
  bytes: number;
  filename: string;
  onProgress: (progress: number) => void;
}) {
  const response = await fetch(url);

  if (response.status === 401) recoverSession("UNAUTHORIZED");
  if (!response.ok || !response.body) {
    throw new Error(`Download failed with status ${response.status}`);
  }

  let received = 0;
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        onProgress(Math.min(received / bytes, 1));
        controller.enqueue(chunk);
      },
    }),
  );
  const file = await new Response(counted, {
    headers: response.headers,
  }).blob();

  keepFile(file, filename);
}
