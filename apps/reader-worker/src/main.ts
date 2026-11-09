import { getDatabase } from "@fabula/db/connection";
import { startReaderJobs } from "@fabula/db/reader-jobs";
import { loadEnvironmentFile } from "@fabula/env/load";
import { startWorker } from "./worker";

loadEnvironmentFile();

const stop = await startWorker(await startReaderJobs(), {
  deadline: 5 * 60 * 1_000,
  heap: 1_024,
});

console.log("reader.worker started");

async function shutDown() {
  await stop();
  await getDatabase().$client.end();
}

process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);
