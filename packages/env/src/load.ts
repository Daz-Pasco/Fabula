import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

const workspaceRoot = fileURLToPath(new URL("../../../", import.meta.url));

export function loadEnvironmentFile() {
  const path = resolve(workspaceRoot, ".env");

  if (process.env.ENV_FILE === undefined && existsSync(path)) {
    loadEnvFile(path);
  }

  if (process.env.ENV_FILE) {
    loadEnvFile(resolve(workspaceRoot, process.env.ENV_FILE));
  }
}
