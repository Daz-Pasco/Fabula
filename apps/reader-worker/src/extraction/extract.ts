import { type ChildProcess, fork } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import type { DocumentFormat } from "@fabula/contracts/reader/documents";
import { getReaderEnvironment } from "@fabula/env/reader";
import { type ExtractionResult, extractionResultSchema } from "./result";

export interface ExtractionLimits {
  deadline: number;
  heap: number;
}

interface Extraction {
  documentId: string;
  format: DocumentFormat;
  textId: string;
}

const program = fileURLToPath(new URL("./child.ts", import.meta.url));

const outOfMemoryExit = 134;

const ranOut = ({ signalCode, exitCode }: ChildProcess) =>
  signalCode === "SIGKILL" ||
  signalCode === "SIGABRT" ||
  exitCode === outOfMemoryExit;

export async function extractText(
  { documentId, format, textId }: Extraction,
  limits: ExtractionLimits,
  signal: AbortSignal,
): Promise<ExtractionResult> {
  signal.throwIfAborted();

  const child = fork(program, [documentId, format, textId], {
    timeout: Math.max(1, limits.deadline),
    killSignal: "SIGKILL",
    execArgv: [
      "--import",
      import.meta.resolve("tsx"),
      `--max-old-space-size=${limits.heap}`,
    ],
    env: { FABULA_READER_ROOT: getReaderEnvironment().FABULA_READER_ROOT },
    stdio: ["pipe", "ignore", "ignore", "ipc"],
  });
  const stop = () => child.kill("SIGKILL");
  let answer: unknown;

  signal.addEventListener("abort", stop, { once: true });
  child.once("message", (message) => {
    answer = message;
  });

  try {
    await Promise.all([once(child, "exit"), once(child, "disconnect")]);
  } finally {
    signal.removeEventListener("abort", stop);
  }

  signal.throwIfAborted();

  if (answer !== undefined) return extractionResultSchema.parse(answer);

  if (ranOut(child)) return { kind: "unreadable", failure: "too-heavy" };

  throw new Error("The extraction ended without an answer");
}
