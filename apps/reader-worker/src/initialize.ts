import { initializeReaderJobs } from "@fabula/db/reader-jobs";
import { loadEnvironmentFile } from "@fabula/env/load";

loadEnvironmentFile();
await initializeReaderJobs();
console.log("reader.jobs ready");
